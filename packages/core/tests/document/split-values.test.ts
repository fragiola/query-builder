// Joined multi-value strings (Epic #26, Issue #24): `splitValues` itself, and the model reading
// `between` "1,5" or `in` "a, b ,c" as its list at load, through `dispatch`, `rule.set-value`,
// `rule.add` and `rule.set-operator`.
import { describe, expect, it } from "vitest";
import { splitValues, typedValue } from "../../src/document/split-values";
import type { FieldConfig, QueryNodeJson } from "../../src/index";
import { createQueryBuilderModel } from "../../src/index";
import { FIELDS, options } from "../fixture";

describe("splitValues", () => {
    it("splits a joined string on commas, each part trimmed", () => {
        expect(splitValues("1,5", 2)).toEqual(["1", "5"]);
        expect(splitValues(" 1 , 5 ", 2)).toEqual(["1", "5"]);
        expect(splitValues("a, b ,c", "n")).toEqual(["a", "b", "c"]);
        expect(splitValues("a", "n")).toEqual(["a"]);
    });

    it("gives back what does not split into the operator's shape", () => {
        for (const value of ["1", "1,2,3", "1 and 5", "1,", ""])
            expect(splitValues(value, 2)).toBe(value);
        expect(splitValues("a,,b", "n")).toBe("a,,b");
        expect(splitValues("1,5", 1)).toBe("1,5");
        expect(splitValues("1,5", 0)).toBe("1,5");
        const list = [1, 5];
        expect(splitValues(list, 2)).toBe(list);
    });

    it("types a number field's numeric strings only", () => {
        expect(typedValue(["1", " 5 ", "x", ""], "number")).toEqual([
            1,
            5,
            "x",
            "",
        ]);
        expect(typedValue(["1", "5"], "text")).toEqual(["1", "5"]);
    });
});

const CODE: FieldConfig = {
    name: "code",
    datatype: "text",
    operators: ["=", "between", "in"],
};

/** A model of one rule. */
const modelOf = (field: string, operator: string, value: unknown) =>
    createQueryBuilderModel(
        {
            version: 1,
            query: {
                type: "group",
                id: "root",
                combinator: "and",
                rules: [
                    { type: "rule", id: "r", field, operator, value },
                ] as QueryNodeJson[],
            },
        },
        options({ fields: [...FIELDS, CODE] }),
    );

const ruleOf = (model: ReturnType<typeof modelOf>) =>
    model.get("query-json").query.rules[0] as { value: unknown };

describe("the model reads a joined string as its list", () => {
    it("loads a number between as two numbers, in the given order, and valid", () => {
        for (const [value, list] of [
            ["1,5", [1, 5]],
            [" 1 , 5 ", [1, 5]],
            ["5,1", [5, 1]],
        ] as const) {
            const model = modelOf("age", "between", value);
            expect(ruleOf(model).value).toEqual(list);
            expect(model.get("validation-by", { nodeId: "r" })).toEqual({
                valid: true,
                reasons: [],
            });
        }
    });

    it("loads a text between as two texts, and an in as its items", () => {
        expect(ruleOf(modelOf("code", "between", "a,b")).value).toEqual([
            "a",
            "b",
        ]);
        expect(ruleOf(modelOf("code", "in", "a, b ,c")).value).toEqual([
            "a",
            "b",
            "c",
        ]);
        expect(ruleOf(modelOf("age", "in", "1, 2")).value).toEqual([1, 2]);
    });

    it("keeps what does not split as given, and invalid", () => {
        for (const value of ["1", "1,2,3", "1 and 5"]) {
            const model = modelOf("age", "between", value);
            expect(ruleOf(model).value).toBe(value);
            expect(
                model.get("validation-by", { nodeId: "r" })?.reasons,
            ).toEqual(["invalid-value"]);
        }
    });

    it("keeps a single-value operator's string, commas and all", () => {
        expect(ruleOf(modelOf("code", "=", "a,b")).value).toBe("a,b");
    });

    it("splits the same through rule.set-value, dispatch and rule.add", () => {
        const model = modelOf("age", "between", [0, 0]);
        expect(
            model.run("rule.set-value", { ruleId: "r", value: " 1 , 5 " }),
        ).toEqual({ ok: true, value: { id: "r" } });
        expect(ruleOf(model).value).toEqual([1, 5]);
        model.dispatch({
            command: "rule.set-value",
            payload: { ruleId: "r", value: "5,1" },
        });
        expect(ruleOf(model).value).toEqual([5, 1]);
        expect(
            model.check("rule.set-value", { ruleId: "r", value: "1 and 5" }),
        ).toMatchObject({
            ok: false,
            error: { code: "invalid_payload", path: "/value" },
        });
        model.run("rule.add", {
            groupId: "root",
            id: "added",
            field: "code",
            operator: "in",
            value: "a, b ,c",
        });
        expect(model.get("query-json").query.rules[1]).toMatchObject({
            value: ["a", "b", "c"],
        });
    });

    it("keeps a joined string the new operator reads on rule.set-operator", () => {
        const model = modelOf("age", "=", "1,5");
        model.run("rule.set-operator", { ruleId: "r", operator: "between" });
        expect(ruleOf(model).value).toEqual([1, 5]);
        const other = modelOf("age", "=", "7");
        other.run("rule.set-operator", { ruleId: "r", operator: "between" });
        expect(ruleOf(other).value).toEqual([0, 0]);
    });

    it("keeps a field value source's names as given", () => {
        const model = createQueryBuilderModel(
            {
                version: 1,
                query: {
                    type: "group",
                    combinator: "and",
                    rules: [
                        {
                            type: "rule",
                            id: "r",
                            field: "age",
                            operator: "between",
                            value: "height, age",
                            valueSource: "field",
                        },
                    ],
                },
            },
            options(),
        );
        expect(ruleOf(model).value).toEqual(["height", "age"]);
    });
});
