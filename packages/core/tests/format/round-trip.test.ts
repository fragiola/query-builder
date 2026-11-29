// Round trips over a generated corpus (Issue #4): parse(format(q)) is a query that formats the same
// as q, for SQL (inline, in every dialect), MongoDB and JsonLogic. The corpus mixes nested and
// negated groups, empty groups and empty `in` lists (left out, Epic #26), every operator, field
// value sources, and the values escaping is about.
import { describe, expect, it } from "vitest";
import { formatJsonLogic } from "../../src/format/jsonlogic/index";
import { formatMongoDb } from "../../src/format/mongodb/index";
import { formatSql, type SqlDialect } from "../../src/format/sql/index";
import type { Group, QueryDocument, QueryNode } from "../../src/index";
import { createQueryBuilderModel } from "../../src/index";
import { parseJsonLogic } from "../../src/parse/jsonlogic/index";
import { parseMongoDb } from "../../src/parse/mongodb/index";
import { parseSql } from "../../src/parse/sql/index";
import { FIELDS } from "./query-of";

/** A seeded pseudo-random source, so the corpus is the same on every run. */
function random(seed: number) {
    let state = seed;
    return () => {
        state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
        return state / 2_147_483_648;
    };
}

const TEXTS = [
    "Ada",
    "O'Brien",
    "50%_off",
    "a!b",
    "back\\slash",
    "comma, inside",
    "",
    "ünï ✓",
    'q"uote',
    "x' OR '1'='1",
];
const NUMBERS = [0, 1, -3, 2.5, 1000, -0.25];
const OPERATORS = {
    text: [
        "=",
        "!=",
        "contains",
        "notContains",
        "startsWith",
        "notStartsWith",
        "endsWith",
        "notEndsWith",
        "in",
        "notIn",
        "null",
        "notNull",
    ],
    number: [
        "=",
        "!=",
        "<",
        "<=",
        ">",
        ">=",
        "between",
        "notBetween",
        "in",
        "notIn",
        "null",
        "notNull",
    ],
} as const;

/** The ids of the corpus's rules with an empty `in` list: the only nodes a format may skip. */
const unfinished = new Set<string>();

function corpus(seed: number, size: number): QueryDocument[] {
    const next = random(seed);
    const pick = <T>(list: readonly T[]): T =>
        list[Math.floor(next() * list.length)] as T;
    let id = 0;
    const rule = (): QueryNode => {
        const numeric = next() < 0.5;
        const field = numeric
            ? pick(["age", "height"])
            : pick(["name", "nickname"]);
        const operator = pick(numeric ? OPERATORS.number : OPERATORS.text);
        const one = () => (numeric ? pick(NUMBERS) : pick(TEXTS));
        const byField = /^(=|!=|<|<=|>|>=)$/.test(operator) && next() < 0.2;
        const value = byField
            ? numeric
                ? field === "age"
                    ? "height"
                    : "age"
                : field === "name"
                  ? "nickname"
                  : "name"
            : /null/i.test(operator)
              ? null
              : /between/i.test(operator)
                ? [...[one(), one()]].sort((a, b) =>
                      typeof a === "number" && typeof b === "number"
                          ? a - b
                          : 0,
                  )
                : /in$/i.test(operator)
                  ? next() < 0.15
                      ? []
                      : [one(), one()]
                  : one();
        if (Array.isArray(value) && value.length === 0)
            unfinished.add(`r${id + 1}`);
        return {
            type: "rule",
            id: `r${++id}`,
            field,
            operator,
            value,
            ...(byField && { valueSource: "field" as const }),
        };
    };
    const group = (depth: number): Group => ({
        type: "group",
        id: `g${++id}`,
        combinator: pick(["and", "or"]),
        ...(next() < 0.25 && { not: true }),
        // an empty group now and then, the root's included
        rules:
            next() < 0.1
                ? []
                : Array.from({ length: 1 + Math.floor(next() * 4) }, () =>
                      depth < 3 && next() < 0.3 ? group(depth + 1) : rule(),
                  ),
    });
    return Array.from({ length: size }, () => ({
        version: 1,
        query: group(0),
    }));
}

/** A parsed document as the model loads it (its ids made), to format again. */
const loaded = (json: unknown) =>
    createQueryBuilderModel(json as never, { fields: FIELDS }).get(
        "query-json",
    );

describe("round trips over a generated corpus", () => {
    const queries = corpus(42, 150);

    it("has empty groups, an empty root and empty in lists", () => {
        const groups = (node: QueryNode): QueryNode[] =>
            node.type === "group" ? [node, ...node.rules.flatMap(groups)] : [];
        const all = queries.flatMap((query) => groups(query.query));
        expect(
            all.filter((node) => node.type === "group" && !node.rules.length)
                .length,
        ).toBeGreaterThan(10);
        expect(queries.some((query) => !query.query.rules.length)).toBe(true);
        expect(unfinished.size).toBeGreaterThan(10);
    });

    it("parseSql(formatSql(q, { inline: true })) formats as q, in every dialect", () => {
        for (const dialect of [
            "ansi",
            "postgres",
            "mysql",
            "sqlite",
            "mssql",
        ] satisfies SqlDialect[]) {
            for (const query of queries) {
                const first = formatSql(query, {
                    fields: FIELDS,
                    inline: true,
                    dialect,
                });
                for (const { nodeId, reason } of first.skipped) {
                    expect(unfinished.has(nodeId), nodeId).toBe(true);
                    expect(reason).toBe("invalid-value");
                }
                const parsed = parseSql(first.sql, { dialect });
                expect(parsed.issues, first.sql).toEqual([]);
                expect(
                    formatSql(loaded(parsed.query), {
                        fields: FIELDS,
                        inline: true,
                        dialect,
                    }).sql,
                    first.sql,
                ).toBe(first.sql);
            }
        }
    });

    it("parseSql of the parameterized form, with its params, formats as q", () => {
        for (const query of queries.slice(0, 40)) {
            const first = formatSql(query, {
                fields: FIELDS,
                dialect: "postgres",
            });
            const parsed = parseSql(first.sql, { params: first.params });
            expect(parsed.issues, first.sql).toEqual([]);
            const again = formatSql(loaded(parsed.query), {
                fields: FIELDS,
                dialect: "postgres",
            });
            expect([again.sql, again.params]).toEqual([
                first.sql,
                first.params,
            ]);
        }
    });

    it("parseMongoDb(formatMongoDb(q)) formats as q", () => {
        for (const query of queries) {
            const first = formatMongoDb(query, { fields: FIELDS });
            const parsed = parseMongoDb(first.query);
            expect(parsed.issues, JSON.stringify(first.query)).toEqual([]);
            expect(
                formatMongoDb(loaded(parsed.query), { fields: FIELDS }).query,
            ).toEqual(first.query);
        }
    });

    it("parseJsonLogic(formatJsonLogic(q)) formats as q", () => {
        for (const query of queries) {
            const first = formatJsonLogic(query, { fields: FIELDS });
            const parsed = parseJsonLogic(first.logic);
            expect(parsed.issues, JSON.stringify(first.logic)).toEqual([]);
            expect(
                formatJsonLogic(loaded(parsed.query), { fields: FIELDS }).logic,
            ).toEqual(first.logic);
        }
    });
});
