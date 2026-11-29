import { describe, expect, it } from "vitest";
import { formatSql } from "../../../src/format/sql/index";
import { doc, FIELDS, group, rule } from "../query-of";

const sql = (
    root: ReturnType<typeof group>,
    options: Partial<Parameters<typeof formatSql>[1]> = {},
) => formatSql(doc(root), { fields: FIELDS, ...options });

describe("formatSql (D7)", () => {
    it("is parameterized by default, a placeholder per value in the dialect's style", () => {
        const root = group("and", [
            rule("name", "=", "Ada"),
            rule("age", ">", 30),
        ]);
        expect(sql(root)).toEqual({
            sql: '"name" = ? AND "age" > ?',
            params: ["Ada", 30],
            skipped: [],
        });
        expect(sql(root, { dialect: "postgres" }).sql).toBe(
            '"name" = $1 AND "age" > $2',
        );
        expect(sql(root, { dialect: "mssql" }).sql).toBe(
            "[name] = @p1 AND [age] > @p2",
        );
        expect(sql(root, { dialect: "mysql" }).sql).toBe(
            "`name` = ? AND `age` > ?",
        );
        expect(sql(root, { dialect: "sqlite" }).sql).toBe(
            '"name" = ? AND "age" > ?',
        );
        expect(sql(root, { placeholder: ":p1" }).sql).toBe(
            '"name" = :p1 AND "age" > :p2',
        );
    });

    it("writes every operator", () => {
        const all = group("and", [
            rule("name", "!=", "a"),
            rule("age", "<=", 1),
            rule("age", ">=", 2),
            rule("age", "<", 3),
            rule("name", "contains", "b"),
            rule("name", "notContains", "c"),
            rule("name", "startsWith", "d"),
            rule("name", "notStartsWith", "e"),
            rule("name", "endsWith", "f"),
            rule("name", "notEndsWith", "g"),
            rule("country", "in", ["pt", "br"]),
            rule("country", "notIn", ["fr"]),
            rule("age", "between", [1, 9]),
            rule("age", "notBetween", [2, 8]),
            rule("born", "null", null),
            rule("born", "notNull", null),
            rule("active", "=", true),
        ]);
        expect(sql(all, { inline: true }).sql.split(" AND ")).toEqual([
            "\"name\" <> 'a'",
            '"age" <= 1',
            '"age" >= 2',
            '"age" < 3',
            "\"name\" LIKE '%b%' ESCAPE '!'",
            "\"name\" NOT LIKE '%c%' ESCAPE '!'",
            "\"name\" LIKE 'd%' ESCAPE '!'",
            "\"name\" NOT LIKE 'e%' ESCAPE '!'",
            "\"name\" LIKE '%f' ESCAPE '!'",
            "\"name\" NOT LIKE '%g' ESCAPE '!'",
            "\"country\" IN ('pt', 'br')",
            "\"country\" NOT IN ('fr')",
            '"age" BETWEEN 1',
            "9",
            '"age" NOT BETWEEN 2',
            "8",
            '"born" IS NULL',
            '"born" IS NOT NULL',
            '"active" = TRUE',
        ]);
        expect(
            sql(group("and", [rule("active", "=", false)]), {
                inline: true,
                dialect: "mssql",
            }).sql,
        ).toBe("[active] = 0");
    });

    it("nests groups in parentheses, writes NOT groups, and writes an empty group as its identity", () => {
        const root = group("or", [
            rule("name", "=", "a"),
            group("and", [rule("age", ">", 1), rule("age", "<", 9)]),
            group("and", [rule("active", "=", true)], { not: true }),
            group("and", [rule("born", "null", null)]),
        ]);
        expect(sql(root, { inline: true }).sql).toBe(
            '"name" = \'a\' OR ("age" > 1 AND "age" < 9) OR NOT ("active" = TRUE) OR "born" IS NULL',
        );
        expect(sql(group("and", [])).sql).toBe("1 = 1");
        expect(sql(group("and", [], { not: true })).sql).toBe("NOT (1 = 1)");
        expect(sql(group("or", [])).sql).toBe("1 = 0");
        expect(sql(group("or", [], { not: true })).sql).toBe("NOT (1 = 0)");
        expect(
            sql(group("or", [rule("age", "=", 1, { muted: true })])).sql,
        ).toBe("1 = 0");
        expect(sql(group("and", [rule("country", "in", [])])).sql).toBe(
            "1 = 0",
        );
        expect(sql(group("and", [rule("country", "notIn", [])])).sql).toBe(
            "1 = 1",
        );
    });

    it("compares with another field for a field value source, quoted like any identifier", () => {
        const root = group("and", [
            rule("age", ">", "height", { valueSource: "field" }),
            rule("age", "between", ["height", "age"], { valueSource: "field" }),
        ]);
        expect(sql(root)).toEqual({
            sql: '"age" > "height" AND "age" BETWEEN "height" AND "age"',
            params: [],
            skipped: [],
        });
    });

    it("writes only configured fields, skips what it cannot write and says why, leaves muted nodes out", () => {
        const root = group("and", [
            rule("name", "=", "ok"),
            rule("password", "=", "x"),
            rule("age", "near", 3),
            rule("age", "between", "1,2"),
            rule("age", ">", "zip", { valueSource: "field" }),
            rule("name", "=", "muted", { muted: true }),
            group("and", [rule("age", "=", 1)], { muted: true }),
            group("xor", [rule("age", "=", 2)]),
        ]);
        const result = sql(root);
        expect(result.sql).toBe('"name" = ?');
        expect(result.params).toEqual(["ok"]);
        expect(result.skipped.map(({ reason }) => reason)).toEqual([
            "unknown-field",
            "unknown-operator",
            "invalid-value",
            "unknown-field",
            "unknown-combinator",
        ]);
    });

    it("types a number field's numeric strings", () => {
        expect(
            sql(
                group("and", [
                    rule("age", "=", "42"),
                    rule("age", "in", ["1", "x"]),
                ]),
            ).params,
        ).toEqual([42, 1, "x"]);
    });
});

describe("escaping and injection (D7)", () => {
    const hostile = "x' OR '1'='1'; DROP TABLE users; --";

    it("never puts a value into the SQL text when parameterized", () => {
        const root = group("and", [
            rule("name", "=", hostile),
            rule("name", "contains", hostile),
            rule("country", "in", [hostile]),
        ]);
        for (const dialect of [
            "ansi",
            "postgres",
            "mysql",
            "sqlite",
            "mssql",
        ] as const) {
            const result = sql(root, { dialect });
            expect(result.sql).not.toContain("DROP");
            expect(result.sql).not.toContain("'1'");
            expect(result.params).toHaveLength(3);
        }
    });

    it("never writes an unconfigured field name, and quotes a configured one per dialect", () => {
        const fields = [{ name: 'we"ird`na]me' }];
        const root = group("and", [
            rule('we"ird`na]me', "=", 1),
            rule("name; DROP TABLE x", "=", 1),
        ]);
        expect(formatSql(doc(root), { fields }).sql).toBe(
            '"we""ird`na]me" = ?',
        );
        expect(formatSql(doc(root), { fields, dialect: "mysql" }).sql).toBe(
            '`we"ird``na]me` = ?',
        );
        expect(formatSql(doc(root), { fields, dialect: "mssql" }).sql).toBe(
            '[we"ird`na]]me] = @p1',
        );
        expect(formatSql(doc(root), { fields }).skipped).toEqual([
            { nodeId: root.rules[1]?.id, reason: "unknown-field" },
        ]);
    });

    it("escapes quotes inline, and backslashes where the dialect reads them (MySQL)", () => {
        const root = group("and", [rule("name", "=", "O'Brien \\ the 'boss'")]);
        expect(sql(root, { inline: true }).sql).toBe(
            "\"name\" = 'O''Brien \\ the ''boss'''",
        );
        expect(sql(root, { inline: true, dialect: "postgres" }).sql).toBe(
            "\"name\" = 'O''Brien \\ the ''boss'''",
        );
        expect(sql(root, { inline: true, dialect: "mysql" }).sql).toBe(
            "`name` = 'O''Brien \\\\ the ''boss'''",
        );
        expect(
            sql(group("and", [rule("name", "=", hostile)]), { inline: true })
                .sql,
        ).toBe("\"name\" = 'x'' OR ''1''=''1''; DROP TABLE users; --'");
    });

    it("escapes LIKE wildcards and the escape character, with an ESCAPE clause", () => {
        const root = group("and", [rule("name", "contains", "50%_off![x]")]);
        expect(sql(root)).toEqual({
            sql: "\"name\" LIKE ? ESCAPE '!'",
            params: ["%50!%!_off!!![x]%"],
            skipped: [],
        });
        expect(sql(root, { inline: true, dialect: "mysql" }).sql).toBe(
            "`name` LIKE '%50!%!_off!!![x]%' ESCAPE '!'",
        );
    });

    it("refuses values that have no literal: objects, nested arrays, non-finite numbers", () => {
        const result = sql(
            group("and", [
                rule("name", "=", { a: 1 }),
                rule("age", "=", Number.NaN),
                rule("country", "in", [["pt"]]),
            ]),
        );
        expect(result.sql).toBe("1 = 1");
        expect(result.skipped.map(({ reason }) => reason)).toEqual([
            "invalid-value",
            "invalid-value",
            "invalid-value",
        ]);
        expect(result.params).toEqual([]);
    });
});

describe("between bounds", () => {
    it("takes arrays (commas inside a bound are text), sorts numeric bounds unless preserveOrder", () => {
        expect(
            sql(group("and", [rule("name", "between", ["a,b", "c,d"])])).params,
        ).toEqual(["a,b", "c,d"]);
        expect(
            sql(group("and", [rule("age", "between", [9, 1])])).params,
        ).toEqual([1, 9]);
        expect(
            sql(group("and", [rule("age", "between", ["9", "1"])])).params,
        ).toEqual([1, 9]);
        expect(
            sql(group("and", [rule("age", "between", [9, 1])]), {
                preserveOrder: true,
            }).params,
        ).toEqual([9, 1]);
        expect(
            sql(
                group("and", [
                    rule("born", "between", ["2026-12-01", "2026-01-01"]),
                ]),
            ).params,
        ).toEqual(["2026-12-01", "2026-01-01"]);
        expect(
            sql(group("and", [rule("age", "between", [1])])).skipped,
        ).toHaveLength(1);
    });
});
