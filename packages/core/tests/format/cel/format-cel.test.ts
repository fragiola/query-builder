import { describe, expect, it } from "vitest";
import { formatCel } from "../../../src/format/cel/index";
import { doc, FIELDS, group, rule } from "../query-of";

const cel = (root: ReturnType<typeof group>, fields = FIELDS) =>
    formatCel(doc(root), { fields });

describe("formatCel", () => {
    it("writes every operator", () => {
        expect(
            cel(
                group("and", [
                    rule("name", "=", "a"),
                    rule("age", "!=", 2),
                    rule("name", "contains", "b"),
                    rule("name", "notStartsWith", "c"),
                    rule("name", "endsWith", "d"),
                    rule("country", "in", ["pt", "br"]),
                    rule("country", "notIn", ["fr"]),
                    rule("age", "between", [9, 1]),
                    rule("age", "notBetween", [1, 2]),
                    rule("born", "null", null),
                    rule("born", "notNull", null),
                    rule("active", "=", true),
                    rule("age", ">=", "height", { valueSource: "field" }),
                ]),
            ).cel,
        ).toBe(
            'name == "a" && age != 2 && name.contains("b") && !(name.startsWith("c")) && name.endsWith("d") && country in ["pt", "br"] && !(country in ["fr"]) && (age >= 1 && age <= 9) && (age < 1 || age > 2) && born == null && born != null && active == true && age >= height',
        );
    });

    it("keeps precedence by parenthesizing every nested group: && binds tighter than ||", () => {
        expect(
            cel(
                group("or", [
                    rule("age", "=", 1),
                    group("and", [rule("age", "=", 2), rule("age", "=", 3)]),
                    group("or", [rule("age", "=", 4), rule("age", "=", 5)], {
                        not: true,
                    }),
                ]),
            ).cel,
        ).toBe("age == 1 || (age == 2 && age == 3) || !(age == 4 || age == 5)");
        expect(
            cel(
                group("and", [
                    group("or", [rule("age", "=", 1), rule("age", "=", 2)]),
                    rule("age", "=", 3),
                ]),
            ).cel,
        ).toBe("(age == 1 || age == 2) && age == 3");
    });

    it("escapes strings: quotes, backslashes and control characters", () => {
        expect(
            cel(group("and", [rule("name", "=", 'say "hi"\\\n\tnow')])).cel,
        ).toBe('name == "say \\"hi\\"\\\\\\n\\tnow"');
    });

    it("skips a field name that is not a CEL identifier", () => {
        const result = cel(
            group("and", [
                rule("first name", "=", "a"),
                rule("user.name", "=", "b"),
            ]),
            [{ name: "first name" }, { name: "user.name" }],
        );
        expect(result.cel).toBe('user.name == "b"');
        expect(result.skipped.map(({ reason }) => reason)).toEqual([
            "invalid-value",
        ]);
    });

    it("writes a between of two fields, each name checked on its own", () => {
        const byField = { valueSource: "field" as const };
        expect(
            cel(
                group("and", [
                    rule("age", "between", ["height", "born"], byField),
                    rule("age", "notBetween", ["height", "born"], byField),
                ]),
            ),
        ).toEqual({
            cel: "(age >= height && age <= born) && (age < height || age > born)",
            skipped: [],
        });
        const result = cel(
            group("and", [
                rule("age", "between", ["height", "my age"], byField),
            ]),
            [{ name: "age" }, { name: "height" }, { name: "my age" }],
        );
        expect(result.cel).toBe("true");
        expect(result.skipped.map(({ reason }) => reason)).toEqual([
            "invalid-value",
        ]);
    });
});
