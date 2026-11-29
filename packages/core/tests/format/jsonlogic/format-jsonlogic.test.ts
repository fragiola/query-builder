import { describe, expect, it } from "vitest";
import { formatJsonLogic } from "../../../src/format/jsonlogic/index";
import { doc, FIELDS, group, rule } from "../query-of";

const logic = (root: ReturnType<typeof group>) =>
    formatJsonLogic(doc(root), { fields: FIELDS });

describe("formatJsonLogic", () => {
    it("writes every operator with standard JsonLogic operations only", () => {
        const v = { var: "name" };
        const a = { var: "age" };
        expect(
            logic(
                group("and", [
                    rule("name", "=", "a"),
                    rule("age", ">=", 1),
                    rule("name", "contains", "b"),
                    rule("name", "notContains", "c"),
                    rule("name", "startsWith", "dd"),
                    rule("name", "endsWith", "eee"),
                    rule("country", "in", ["pt"]),
                    rule("country", "notIn", ["br"]),
                    rule("age", "between", [9, 1]),
                    rule("age", "notBetween", [1, 2]),
                    rule("born", "null", null),
                    rule("born", "notNull", null),
                    rule("age", "<", "height", { valueSource: "field" }),
                ]),
            ),
        ).toEqual({
            logic: {
                and: [
                    { "==": [v, "a"] },
                    { ">=": [a, 1] },
                    { in: ["b", v] },
                    { "!": { in: ["c", v] } },
                    { "==": [{ substr: [v, 0, 2] }, "dd"] },
                    { "==": [{ substr: [v, -3] }, "eee"] },
                    { in: [{ var: "country" }, ["pt"]] },
                    { "!": { in: [{ var: "country" }, ["br"]] } },
                    { "<=": [1, a, 9] },
                    { "!": { "<=": [1, a, 2] } },
                    { "==": [{ var: "born" }, null] },
                    { "!=": [{ var: "born" }, null] },
                    { "<": [a, { var: "height" }] },
                ],
            },
            skipped: [],
        });
    });

    it("negates groups with !, and writes empty groups as their identity", () => {
        expect(logic(group("or", [], { not: true })).logic).toEqual({
            "!": false,
        });
        expect(logic(group("and", [])).logic).toBe(true);
    });
});
