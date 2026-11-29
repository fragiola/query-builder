import { describe, expect, it } from "vitest";
import {
    arityOf,
    defaultValueOf,
    editorOf,
    optionsOf,
    resolveConfig,
} from "../../src/config/resolve-fields";
import { FIELDS } from "../fixture";

const config = resolveConfig({ fields: FIELDS });
const field = (name: string) => {
    const found = config.fields.get(name);
    if (!found) throw new Error(name);
    return found;
};

describe("datatype inference (D2)", () => {
    it("gives each datatype its operators, in the order a control lists them", () => {
        expect(field("firstName").operators).toEqual([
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
        ]);
        expect(field("age").operators).toEqual([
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
        ]);
        expect(field("birthday").operators).toEqual([
            "=",
            "!=",
            "<",
            "<=",
            ">",
            ">=",
            "between",
            "notBetween",
            "null",
            "notNull",
        ]);
        expect(field("isMember").operators).toEqual(["=", "null", "notNull"]);
        expect(field("country").operators).toEqual([
            "=",
            "!=",
            "in",
            "notIn",
            "null",
            "notNull",
        ]);
    });

    it("infers select from values and text otherwise; the config's own lists win", () => {
        const resolved = resolveConfig({
            fields: [
                { name: "a" },
                { name: "b", values: [{ value: 1 }] },
                {
                    name: "c",
                    datatype: "number",
                    operators: ["=", "between"],
                    valueSources: ["field"],
                },
            ],
        });
        expect(resolved.fields.get("a")?.datatype).toBe("text");
        expect(resolved.fields.get("b")?.datatype).toBe("select");
        expect(resolved.fields.get("c")?.operators).toEqual(["=", "between"]);
        expect(resolved.fields.get("c")?.valueSources).toEqual(["field"]);
        expect(resolved.fields.get("a")?.valueSources).toEqual(["value"]);
        expect(resolved.fieldNames).toEqual(["a", "b", "c"]);
        expect(resolved.combinators).toEqual(["and", "or"]);
    });

    it("compares a field with the other fields of its datatype, unless told", () => {
        expect(field("age").comparableFields).toEqual([{ value: "height" }]);
        expect(field("firstName").comparableFields).toEqual([
            { value: "lastName" },
        ]);
        const told = resolveConfig({
            fields: [
                { name: "a", comparableFields: ["b"] },
                { name: "b", datatype: "number" },
            ],
        });
        expect(told.fields.get("a")?.comparableFields).toEqual([
            { value: "b" },
        ]);
    });

    it("gives each datatype its default value, and the field's own default first", () => {
        expect(defaultValueOf(config, field("firstName"), "=")).toBe("");
        expect(defaultValueOf(config, field("age"), "<")).toBe(0);
        expect(defaultValueOf(config, field("isMember"), "=")).toBe(false);
        expect(defaultValueOf(config, field("birthday"), "=")).toBe("");
        const own = resolveConfig({
            fields: [{ name: "n", datatype: "number", defaultValue: 18 }],
        });
        const n = own.fields.get("n");
        expect(n && defaultValueOf(own, n, "=")).toBe(18);
        expect(n && defaultValueOf(own, n, "between")).toEqual([18, 18]);
    });

    it("holds between and in values as arrays, never joined strings, and null checks as null", () => {
        expect(defaultValueOf(config, field("age"), "between")).toEqual([0, 0]);
        expect(defaultValueOf(config, field("age"), "notBetween")).toEqual([
            0, 0,
        ]);
        expect(defaultValueOf(config, field("birthday"), "between")).toEqual([
            "",
            "",
        ]);
        expect(defaultValueOf(config, field("firstName"), "in")).toEqual([]);
        expect(defaultValueOf(config, field("country"), "notIn")).toEqual([]);
        expect(defaultValueOf(config, field("age"), "null")).toBeNull();
        expect(defaultValueOf(config, field("age"), "notNull")).toBeNull();
    });

    it("starts a select on its first option, skipping an empty first option group", () => {
        expect(defaultValueOf(config, field("country"), "=")).toBe("pt");
        expect(optionsOf(field("country").config.values)).toEqual([
            { value: "pt" },
            { value: "fr" },
            { value: "br" },
        ]);
        const empty = resolveConfig({
            fields: [{ name: "s", values: [{ label: "x", options: [] }] }],
        });
        const s = empty.fields.get("s");
        expect(s && defaultValueOf(empty, s, "=")).toBe("");
        expect(optionsOf()).toEqual([]);
    });

    it("knows each operator's arity, the app's operators first", () => {
        expect(arityOf(config, "=")).toBe(1);
        expect(arityOf(config, "between")).toBe(2);
        expect(arityOf(config, "notBetween")).toBe(2);
        expect(arityOf(config, "in")).toBe("n");
        expect(arityOf(config, "notIn")).toBe("n");
        expect(arityOf(config, "null")).toBe(0);
        expect(arityOf(config, "notNull")).toBe(0);
        expect(arityOf(config, "contains")).toBe(1);
        const own = resolveConfig({
            fields: [],
            operators: [
                { name: "near", arity: 2 },
                { name: "notIn", arity: 1 },
                { name: "isEmpty", arity: 0 },
            ],
        });
        expect(arityOf(own, "near")).toBe(2);
        expect(arityOf(own, "notIn")).toBe(1);
        expect(arityOf(own, "isEmpty")).toBe(0);
    });

    it("infers each value's editor from the datatype and the arity", () => {
        expect(editorOf("text", 1)).toBe("text");
        expect(editorOf("number", 2)).toBe("number");
        expect(editorOf("date", 1)).toBe("date");
        expect(editorOf("boolean", 1)).toBe("checkbox");
        expect(editorOf("select", 1)).toBe("select");
        expect(editorOf("select", "n")).toBe("multiselect");
        expect(editorOf("number", 0)).toBe("none");
    });
});
