import { describe, expect, it } from "vitest";
import { parseSql } from "../../../src/parse/sql/index";

const rules = (sql: string, options = {}) =>
    parseSql(sql, options).query?.query;

describe("parseSql", () => {
    it("reads comparisons, AND before OR, NOT, parentheses, into flattened groups", () => {
        expect(
            parseSql(
                "a = 1 AND b <> 'x' OR NOT (c >= 2.5 AND d IS NULL) OR e IS NOT NULL",
            ),
        ).toEqual({
            query: {
                version: 1,
                query: {
                    type: "group",
                    combinator: "or",
                    rules: [
                        {
                            type: "group",
                            combinator: "and",
                            rules: [
                                {
                                    type: "rule",
                                    field: "a",
                                    operator: "=",
                                    value: 1,
                                },
                                {
                                    type: "rule",
                                    field: "b",
                                    operator: "!=",
                                    value: "x",
                                },
                            ],
                        },
                        {
                            type: "group",
                            combinator: "and",
                            not: true,
                            rules: [
                                {
                                    type: "rule",
                                    field: "c",
                                    operator: ">=",
                                    value: 2.5,
                                },
                                {
                                    type: "rule",
                                    field: "d",
                                    operator: "null",
                                    value: null,
                                },
                            ],
                        },
                        {
                            type: "rule",
                            field: "e",
                            operator: "notNull",
                            value: null,
                        },
                    ],
                },
            },
            issues: [],
        });
    });

    it("reads LIKE patterns back into text operators, with their escapes", () => {
        expect(
            rules(
                "a LIKE '%x!%y%' ESCAPE '!' AND b NOT LIKE 'st%' AND c LIKE '%end' AND d LIKE 'exact'",
            )?.rules,
        ).toEqual([
            { type: "rule", field: "a", operator: "contains", value: "x%y" },
            {
                type: "rule",
                field: "b",
                operator: "notStartsWith",
                value: "st",
            },
            { type: "rule", field: "c", operator: "endsWith", value: "end" },
            { type: "rule", field: "d", operator: "=", value: "exact" },
        ]);
        expect(parseSql("a LIKE 'x%y'").issues).toEqual([
            {
                message:
                    "a LIKE pattern with wildcards inside is not supported",
                at: 7,
            },
        ]);
    });

    it("reads IN, BETWEEN, booleans, a field on the right, and every identifier quoting", () => {
        expect(
            rules(
                '"my col" IN (\'pt\', \'br\') AND `b` NOT IN (1) AND [c d] BETWEEN 1 AND 9 AND e = TRUE AND f > g AND h NOT BETWEEN "x" AND "y"',
            )?.rules,
        ).toEqual([
            {
                type: "rule",
                field: "my col",
                operator: "in",
                value: ["pt", "br"],
            },
            { type: "rule", field: "b", operator: "notIn", value: [1] },
            { type: "rule", field: "c d", operator: "between", value: [1, 9] },
            { type: "rule", field: "e", operator: "=", value: true },
            {
                type: "rule",
                field: "f",
                operator: ">",
                value: "g",
                valueSource: "field",
            },
            {
                type: "rule",
                field: "h",
                operator: "notBetween",
                value: ["x", "y"],
                valueSource: "field",
            },
        ]);
        expect(rules('"a""b" = 1')?.rules[0]).toMatchObject({ field: 'a"b' });
    });

    it("reads strings per dialect: '' everywhere, backslash escapes in MySQL only", () => {
        expect(rules("a = 'O''Brien \\ x'")?.rules[0]).toMatchObject({
            value: "O'Brien \\ x",
        });
        expect(
            rules("a = 'O\\'Brien \\\\ x\\n'", { dialect: "mysql" })?.rules[0],
        ).toMatchObject({ value: "O'Brien \\ x\n" });
    });

    it("fills placeholders from params, and skips a SELECT … WHERE prefix", () => {
        expect(
            rules("SELECT * FROM t WHERE a = ? AND b IN (?, ?)", {
                params: [1, "x", "y"],
            })?.rules,
        ).toEqual([
            { type: "rule", field: "a", operator: "=", value: 1 },
            { type: "rule", field: "b", operator: "in", value: ["x", "y"] },
        ]);
        expect(
            rules("a = $2 AND b = :p1 AND c = @p1", {
                params: ["one", "two"],
            })?.rules.map((rule) => rule.type === "rule" && rule.value),
        ).toEqual(["two", "one", "one"]);
        expect(parseSql("a = ?").issues).toEqual([
            { message: "no value for ?", at: 4 },
        ]);
    });

    it("reads a quoted keyword as a column", () => {
        expect(parseSql('"and" = 1').query?.query.rules[0]).toMatchObject({
            field: "and",
        });
    });

    it("answers bad SQL with an issue and its offset, never a throw", () => {
        for (const [sql, issue] of [
            ["a = ", { message: "expected a value", at: 4 }],
            ["a = 1 AND", { message: "expected a field", at: 9 }],
            ["(a = 1", { message: 'expected ")"', at: 6 }],
            ["a = 1 b", { message: "unexpected text", at: 6 }],
            ["a ~ 1", { message: "unexpected character", at: 2 }],
            ["a NOT = 1", { message: "expected LIKE, IN or BETWEEN", at: 6 }],
            ["a IS 1", { message: "expected NULL", at: 5 }],
            ["a BETWEEN 1 OR 2", { message: "expected AND", at: 12 }],
            ["", { message: "expected a field", at: 0 }],
            // a keyword is no column, unquoted
            ["age > AND b = 1", { message: "expected a value", at: 6 }],
            ["IN = 1", { message: "expected a field", at: 0 }],
        ] as const) {
            expect(parseSql(sql), sql).toEqual({
                query: null,
                issues: [issue],
            });
        }
    });
});
