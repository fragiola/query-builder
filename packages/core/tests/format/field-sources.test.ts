// A `field` value source in every format (the review of 0.1.0): a null check reads no value, so
// the source an earlier operator left on its rule names no field and the check is written; an
// `in` list of fields, which `formatSql` writes, is read back by `parseSql`.
import { describe, expect, it } from "vitest";
import { formatCel } from "../../src/format/cel/index";
import { formatJsonLogic } from "../../src/format/jsonlogic/index";
import { formatMongoDb } from "../../src/format/mongodb/index";
import { formatSql, type SqlDialect } from "../../src/format/sql/index";
import type { FieldConfig, QueryDocument } from "../../src/index";
import { createQueryBuilderModel } from "../../src/index";
import { parseJsonLogic } from "../../src/parse/jsonlogic/index";
import { parseMongoDb } from "../../src/parse/mongodb/index";
import { parseSql } from "../../src/parse/sql/index";
import { doc, group, rule } from "./query-of";

const FIELDS: readonly FieldConfig[] = ["age", "height", "weight"].map(
    (name) => ({ name, datatype: "number", valueSources: ["value", "field"] }),
);
const DIALECTS = [
    "ansi",
    "postgres",
    "mysql",
    "sqlite",
    "mssql",
] satisfies SqlDialect[];

/** A rule compared with a field, then made a null check, through the model's own commands. */
const nullCheck = (operator: "null" | "notNull"): QueryDocument => {
    const model = createQueryBuilderModel(
        doc(group("and", [{ ...rule("age", "=", 1), id: "check" }])),
        { fields: FIELDS },
    );
    model.run("rule.set-value-source", {
        ruleId: "check",
        valueSource: "field",
    });
    model.run("rule.set-operator", { ruleId: "check", operator });
    expect(model.is("query-valid")).toBe(true);
    return model.get("query-json");
};

/** A parsed document as the model loads it (its ids made), to format again. */
const loaded = (json: unknown) =>
    createQueryBuilderModel(json as never, { fields: FIELDS }).get(
        "query-json",
    );

describe("a null check on a rule that had a field value source", () => {
    it("keeps the source in the document, which every format writes as the null check", () => {
        const isNull = nullCheck("null");
        const notNull = nullCheck("notNull");
        expect(isNull.query.rules[0]).toMatchObject({
            operator: "null",
            valueSource: "field",
        });
        expect(formatSql(isNull, { fields: FIELDS })).toEqual({
            sql: '"age" IS NULL',
            params: [],
            skipped: [],
        });
        expect(formatSql(notNull, { fields: FIELDS, inline: true })).toEqual({
            sql: '"age" IS NOT NULL',
            params: [],
            skipped: [],
        });
        expect(formatMongoDb(isNull, { fields: FIELDS })).toEqual({
            query: { $and: [{ age: null }] },
            skipped: [],
        });
        expect(formatMongoDb(notNull, { fields: FIELDS })).toEqual({
            query: { $and: [{ age: { $ne: null } }] },
            skipped: [],
        });
        expect(formatJsonLogic(isNull, { fields: FIELDS })).toEqual({
            logic: { and: [{ "==": [{ var: "age" }, null] }] },
            skipped: [],
        });
        expect(formatJsonLogic(notNull, { fields: FIELDS })).toEqual({
            logic: { and: [{ "!=": [{ var: "age" }, null] }] },
            skipped: [],
        });
        expect(formatCel(isNull, { fields: FIELDS })).toEqual({
            cel: "age == null",
            skipped: [],
        });
        expect(formatCel(notNull, { fields: FIELDS })).toEqual({
            cel: "age != null",
            skipped: [],
        });
    });

    it("parses back to a query that formats the same, in every format that has a parser", () => {
        for (const query of [nullCheck("null"), nullCheck("notNull")]) {
            const sql = formatSql(query, { fields: FIELDS, inline: true }).sql;
            expect(
                formatSql(loaded(parseSql(sql).query), {
                    fields: FIELDS,
                    inline: true,
                }).sql,
            ).toBe(sql);
            const mongo = formatMongoDb(query, { fields: FIELDS }).query;
            expect(
                formatMongoDb(loaded(parseMongoDb(mongo).query), {
                    fields: FIELDS,
                }).query,
            ).toEqual(mongo);
            const logic = formatJsonLogic(query, { fields: FIELDS }).logic;
            expect(
                formatJsonLogic(loaded(parseJsonLogic(logic).query), {
                    fields: FIELDS,
                }).logic,
            ).toEqual(logic);
        }
    });

    it("still skips a comparison with a field that is not configured", () => {
        const result = formatSql(
            doc(
                group("and", [
                    rule("age", "=", "secret", { valueSource: "field" }),
                ]),
            ),
            { fields: FIELDS },
        );
        expect(result.sql).toBe("1 = 1");
        expect(result.skipped.map(({ reason }) => reason)).toEqual([
            "unknown-field",
        ]);
    });
});

describe("an in list of fields", () => {
    const query = doc(
        group("and", [
            rule("age", "in", ["height", "weight"], { valueSource: "field" }),
            rule("age", "notIn", ["weight"], { valueSource: "field" }),
        ]),
    );

    it("parses back from formatSql to a query that formats the same, in every dialect", () => {
        for (const dialect of DIALECTS) {
            for (const inline of [true, false]) {
                const first = formatSql(query, {
                    fields: FIELDS,
                    inline,
                    dialect,
                });
                expect(first.skipped).toEqual([]);
                expect(first.params).toEqual([]);
                const parsed = parseSql(first.sql, {
                    dialect,
                    params: first.params,
                });
                expect(parsed.issues, first.sql).toEqual([]);
                expect(parsed.query?.query.rules).toEqual([
                    {
                        type: "rule",
                        field: "age",
                        operator: "in",
                        value: ["height", "weight"],
                        valueSource: "field",
                    },
                    {
                        type: "rule",
                        field: "age",
                        operator: "notIn",
                        value: ["weight"],
                        valueSource: "field",
                    },
                ]);
                expect(
                    formatSql(loaded(parsed.query), {
                        fields: FIELDS,
                        inline,
                        dialect,
                    }).sql,
                ).toBe(first.sql);
            }
        }
    });

    it("never writes a listed name that is not a configured field, parsed or not", () => {
        const hostile = 'x" OR 1=1 --';
        const parsed = parseSql(`"age" IN ("height", "x"" OR 1=1 --")`);
        expect(parsed.query?.query.rules[0]).toMatchObject({
            value: ["height", hostile],
            valueSource: "field",
        });
        for (const dialect of DIALECTS) {
            for (const inline of [true, false]) {
                const result = formatSql(parsed.query as never, {
                    fields: FIELDS,
                    inline,
                    dialect,
                });
                expect(result.sql).toBe("1 = 1");
                expect(result.params).toEqual([]);
                expect(result.skipped.map(({ reason }) => reason)).toEqual([
                    "unknown-field",
                ]);
            }
        }
    });
});
