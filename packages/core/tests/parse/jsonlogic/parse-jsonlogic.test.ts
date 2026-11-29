import { describe, expect, it } from "vitest";
import { parseJsonLogic } from "../../../src/parse/jsonlogic/index";

const rules = (logic: unknown) => parseJsonLogic(logic).query?.query;

describe("parseJsonLogic", () => {
    it("reads comparisons on either side, null checks, in, substr, between and fields", () => {
        const v = { var: "x" };
        expect(
            rules({
                and: [
                    { "==": [v, 1] },
                    { "===": [v, "a"] },
                    { "<": [5, v] },
                    { "!=": [v, null] },
                    { in: [v, ["a", "b"]] },
                    { in: ["sub", v] },
                    { "==": [{ substr: [v, 0, 2] }, "ab"] },
                    { "==": [{ substr: [v, -2] }, "yz"] },
                    { "<=": [1, v, 9] },
                    { "<=": [{ var: "lo" }, v, { var: "hi" }] },
                    { ">": [v, { var: "y" }] },
                    { "!!": [{ "==": [v, 2] }] },
                ],
            })?.rules,
        ).toEqual([
            { type: "rule", field: "x", operator: "=", value: 1 },
            { type: "rule", field: "x", operator: "=", value: "a" },
            { type: "rule", field: "x", operator: ">", value: 5 },
            { type: "rule", field: "x", operator: "notNull", value: null },
            { type: "rule", field: "x", operator: "in", value: ["a", "b"] },
            { type: "rule", field: "x", operator: "contains", value: "sub" },
            { type: "rule", field: "x", operator: "startsWith", value: "ab" },
            { type: "rule", field: "x", operator: "endsWith", value: "yz" },
            { type: "rule", field: "x", operator: "between", value: [1, 9] },
            {
                type: "rule",
                field: "x",
                operator: "between",
                value: ["lo", "hi"],
                valueSource: "field",
            },
            {
                type: "rule",
                field: "x",
                operator: ">",
                value: "y",
                valueSource: "field",
            },
            { type: "rule", field: "x", operator: "=", value: 2 },
        ]);
    });

    it("reads ! as the opposite operator, or a negated group", () => {
        expect(rules({ "!": { in: [{ var: "x" }, [1]] } })?.rules).toEqual([
            { type: "rule", field: "x", operator: "notIn", value: [1] },
        ]);
        expect(
            rules({ "!": { or: [{ "==": [{ var: "a" }, 1] }] } }),
        ).toMatchObject({ combinator: "or", not: true });
        expect(rules({ "!": { "<": [{ var: "a" }, 1] } })).toMatchObject({
            combinator: "and",
            not: true,
        });
        expect(rules(true)).toEqual({
            type: "group",
            combinator: "and",
            rules: [],
        });
    });

    it("answers what it cannot read with an issue at its JSON path", () => {
        expect(parseJsonLogic({ and: [{ "+": [1, 2] }] })).toEqual({
            query: null,
            issues: [
                {
                    message: '"+" in this form is not supported',
                    at: "/and/0/+",
                },
            ],
        });
        expect(parseJsonLogic({ "==": [1, 2], "!=": [1, 2] }).issues).toEqual([
            { message: "expected one operation", at: "" },
        ]);
    });
});
