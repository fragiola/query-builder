import { describe, expect, it } from "vitest";
import { modelOf } from "../fixture";

const ruleOf = (model: ReturnType<typeof modelOf>, id: string) =>
    model.get("node-by", { id });

describe("rule.add", () => {
    it("adds the first field with its first operator and default value, at the end", () => {
        const model = modelOf();
        expect(model.run("rule.add", { groupId: "root" })).toEqual({
            ok: true,
            value: { id: "id1" },
        });
        expect(model.get("query").rules.at(-1)).toEqual({
            type: "rule",
            id: "id1",
            field: "firstName",
            operator: "=",
            value: "",
        });
    });

    it("takes a field, operator, value, index and id", () => {
        const model = modelOf();
        model.run("rule.add", {
            groupId: "g1",
            index: 0,
            id: "new",
            field: "age",
            operator: "between",
            value: [1, 9],
        });
        expect(model.get("group-children-ids-by", { groupId: "g1" })).toEqual([
            "new",
            "r3",
        ]);
        expect(ruleOf(model, "new")).toMatchObject({
            field: "age",
            operator: "between",
            value: [1, 9],
        });
        model.run("rule.add", {
            groupId: "g1",
            index: 99,
            id: "last",
            field: "age",
        });
        expect(model.get("group-children-ids-by", { groupId: "g1" })).toEqual([
            "new",
            "r3",
            "last",
        ]);
        expect(ruleOf(model, "last")).toMatchObject({
            operator: "=",
            value: 0,
        });
    });

    it("starts a between with two bounds and an in with a list", () => {
        const model = modelOf();
        model.run("rule.add", {
            groupId: "root",
            id: "b",
            field: "age",
            operator: "between",
        });
        model.run("rule.add", {
            groupId: "root",
            id: "i",
            field: "country",
            operator: "in",
        });
        expect(ruleOf(model, "b")).toMatchObject({ value: [0, 0] });
        expect(ruleOf(model, "i")).toMatchObject({ value: [] });
    });

    it("refuses an unknown group, field or operator, a taken id and a value that does not fit", () => {
        const model = modelOf();
        expect(model.run("rule.add", { groupId: "nope" })).toEqual({
            ok: false,
            error: { code: "not_found", message: 'no group "nope"' },
        });
        expect(model.run("rule.add", { groupId: "r1" }).ok).toBe(false);
        expect(
            model.check("rule.add", { groupId: "root", field: "zip" }),
        ).toEqual({
            ok: false,
            error: {
                code: "refused",
                message: '"zip" is not a field',
                path: "/field",
            },
        });
        expect(
            model.check("rule.add", {
                groupId: "root",
                field: "isMember",
                operator: "contains",
            }),
        ).toMatchObject({
            error: { code: "refused", path: "/operator" },
        });
        expect(
            model.check("rule.add", { groupId: "root", id: "r1" }),
        ).toMatchObject({
            error: { code: "refused", path: "/id" },
        });
        expect(
            model.check("rule.add", {
                groupId: "root",
                field: "age",
                operator: "between",
                value: "1,2",
            }),
        ).toMatchObject({
            error: {
                code: "invalid_payload",
                path: "/value",
                message: "the value must be an array of two bounds",
            },
        });
        expect(model.get("query-json").query.rules).toHaveLength(3);
    });
});

describe("rule.set-field", () => {
    it("resets the operator, the value and the value source to the field's defaults", () => {
        const model = modelOf();
        model.run("rule.set-value-source", {
            ruleId: "r2",
            valueSource: "field",
        });
        expect(ruleOf(model, "r2")).toMatchObject({
            valueSource: "field",
            value: "height",
        });
        model.run("rule.set-field", { ruleId: "r2", field: "country" });
        expect(ruleOf(model, "r2")).toEqual({
            type: "rule",
            id: "r2",
            field: "country",
            operator: "=",
            value: "pt",
        });
    });

    it("refuses an unknown field and a missing rule", () => {
        const model = modelOf();
        expect(
            model.check("rule.set-field", { ruleId: "r1", field: "zip" }).ok,
        ).toBe(false);
        expect(
            model.check("rule.set-field", { ruleId: "g1", field: "age" }),
        ).toMatchObject({ error: { code: "not_found" } });
    });
});

describe("rule.set-operator", () => {
    it("keeps a value that fits the new operator, and resets one that does not", () => {
        const model = modelOf();
        model.run("rule.set-operator", { ruleId: "r2", operator: ">=" });
        expect(ruleOf(model, "r2")).toMatchObject({
            operator: ">=",
            value: 30,
        });
        model.run("rule.set-operator", { ruleId: "r2", operator: "between" });
        expect(ruleOf(model, "r2")).toMatchObject({ value: [0, 0] });
        model.run("rule.set-operator", {
            ruleId: "r2",
            operator: "notBetween",
        });
        expect(ruleOf(model, "r2")).toMatchObject({ value: [0, 0] });
        model.run("rule.set-operator", { ruleId: "r2", operator: "null" });
        expect(ruleOf(model, "r2")).toMatchObject({ value: null });
        model.run("rule.set-operator", { ruleId: "r2", operator: "in" });
        expect(ruleOf(model, "r2")).toMatchObject({ value: [] });
    });

    it("refuses an operator its field does not allow", () => {
        expect(
            modelOf().check("rule.set-operator", {
                ruleId: "r1",
                operator: "between",
            }),
        ).toMatchObject({
            error: { code: "refused", path: "/operator" },
        });
    });
});

describe("rule.set-value", () => {
    it("sets the value, a frozen copy", () => {
        const model = modelOf();
        const value = ["fr"];
        model.run("rule.set-value", { ruleId: "r3", value });
        const rule = ruleOf(model, "r3");
        expect(rule).toMatchObject({ value: ["fr"] });
        value.push("x");
        expect(rule?.type === "rule" && rule.value).toEqual(["fr"]);
    });

    it("refuses a value that does not fit the operator", () => {
        const model = modelOf();
        expect(
            model.check("rule.set-value", { ruleId: "r3", value: "pt,br" }),
        ).toMatchObject({
            error: {
                code: "invalid_payload",
                message: "the value must be an array",
            },
        });
        expect(
            model.check("rule.set-value", { ruleId: "r1", value: ["a"] }),
        ).toMatchObject({
            error: { message: "the value must be a single value" },
        });
        model.run("rule.set-operator", { ruleId: "r1", operator: "null" });
        expect(model.can("rule.set-value", { ruleId: "r1", value: "x" })).toBe(
            false,
        );
        expect(model.can("rule.set-value", { ruleId: "r1", value: null })).toBe(
            true,
        );
    });
});

describe("rule.set-value-source", () => {
    it("compares with another field (a field name value) and back", () => {
        const model = modelOf();
        expect(
            model.run("rule.set-value-source", {
                ruleId: "r2",
                valueSource: "field",
            }).ok,
        ).toBe(true);
        expect(ruleOf(model, "r2")).toMatchObject({
            valueSource: "field",
            value: "height",
        });
        model.run("rule.set-operator", { ruleId: "r2", operator: "between" });
        expect(ruleOf(model, "r2")).toMatchObject({
            value: ["height", "height"],
        });
        model.run("rule.set-value-source", {
            ruleId: "r2",
            valueSource: "value",
        });
        expect(ruleOf(model, "r2")).toEqual({
            type: "rule",
            id: "r2",
            field: "age",
            operator: "between",
            value: [0, 0],
        });
    });

    it("refuses a source the field does not take", () => {
        expect(
            modelOf().check("rule.set-value-source", {
                ruleId: "r1",
                valueSource: "field",
            }),
        ).toMatchObject({
            error: { code: "refused", path: "/valueSource" },
        });
    });
});
