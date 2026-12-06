import { describe, expect, it } from "vitest";
import { formatJsonLogic } from "../../../src/format/jsonlogic/index";
import { parseJsonLogic } from "../../../src/parse/jsonlogic/index";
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

    it("writes an empty ending as the empty start, true for every text, and reads it back", () => {
        const v = { var: "name" };
        const written = logic(
            group("and", [
                rule("name", "endsWith", ""),
                rule("name", "notEndsWith", ""),
                rule("name", "startsWith", ""),
            ]),
        );
        const empty = { "==": [{ substr: [v, 0, 0] }, ""] };
        expect(written).toEqual({
            logic: { and: [empty, { "!": empty }, empty] },
            skipped: [],
        });
        // JsonLogic's substr(text, start, length) of the form written, for any text
        for (const text of ["", "Ada", "x y"]) {
            expect(text.slice(0, 0)).toBe("");
            // the form written before: from -0, the whole text, equal to "" only when empty
            expect(text.slice(-0) === "").toBe(text === "");
        }
        const parsed = parseJsonLogic(written.logic);
        expect(parsed.issues).toEqual([]);
        expect(parsed.query?.query.rules).toEqual([
            { type: "rule", field: "name", operator: "startsWith", value: "" },
            {
                type: "rule",
                field: "name",
                operator: "notStartsWith",
                value: "",
            },
            { type: "rule", field: "name", operator: "startsWith", value: "" },
        ]);
    });

    it("negates groups with !", () => {
        expect(
            logic(group("or", [rule("age", "=", 1)], { not: true })).logic,
        ).toEqual({ "!": { or: [{ "==": [{ var: "age" }, 1] }] } });
    });
});
