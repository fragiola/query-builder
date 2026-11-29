import { describe, expect, it, vi } from "vitest";
import type { QueryNode } from "../../src/index";
import { bigQuery, deepestRule, FIELDS, modelOf } from "../fixture";

describe("validation as data (D4)", () => {
    it("never blocks an edit: it reports each node's result by id", () => {
        const model = modelOf(undefined, {
            fields: [
                ...FIELDS.filter((field) => field.name !== "age"),
                {
                    name: "age",
                    datatype: "number",
                    validator: (rule) =>
                        typeof rule.value === "number" && rule.value >= 0
                            ? true
                            : { valid: false, reasons: [{ code: "negative" }] },
                },
            ],
        });
        expect(
            model.run("rule.set-value", { ruleId: "r2", value: -1 }).ok,
        ).toBe(true);
        expect(model.get("validation-by", { nodeId: "r2" })).toEqual({
            valid: false,
            reasons: [{ code: "negative" }],
        });
        expect(model.get("validation")).toEqual({
            root: { valid: true, reasons: [] },
            r1: { valid: true, reasons: [] },
            r2: { valid: false, reasons: [{ code: "negative" }] },
            g1: { valid: true, reasons: [] },
            r3: { valid: true, reasons: [] },
        });
        expect(model.is("query-valid")).toBe(false);
        model.run("rule.set-value", { ruleId: "r2", value: 3 });
        expect(model.is("query-valid")).toBe(true);
        expect(model.get("validation-by", { nodeId: "nope" })).toBeUndefined();
    });

    it("reports unknown fields, operators and combinators, and values that do not fit", () => {
        const model = modelOf(
            {
                version: 1,
                query: {
                    type: "group",
                    id: "root",
                    combinator: "and",
                    rules: [
                        {
                            type: "rule",
                            id: "a",
                            field: "zip",
                            operator: "=",
                            value: 1,
                        },
                        {
                            type: "rule",
                            id: "b",
                            field: "age",
                            operator: "contains",
                            value: 1,
                        },
                        {
                            type: "rule",
                            id: "c",
                            field: "age",
                            operator: "between",
                            value: "1,2,3",
                        },
                    ],
                },
            },
            {},
        );
        expect(model.get("validation-by", { nodeId: "a" })?.reasons).toEqual([
            "unknown-field",
        ]);
        expect(model.get("validation-by", { nodeId: "b" })?.reasons).toEqual([
            "unknown-operator",
        ]);
        expect(model.get("validation-by", { nodeId: "c" })?.reasons).toEqual([
            "invalid-value",
        ]);
    });

    it("runs the query validator on every node, with its reasons", () => {
        const model = modelOf(undefined, {
            validator: (node) =>
                node.type === "group" && node.rules.length === 0
                    ? { valid: false, reasons: ["empty"] }
                    : true,
        });
        model.run("group.add", { groupId: "root", id: "e" });
        expect(model.get("validation-by", { nodeId: "e" })).toEqual({
            valid: false,
            reasons: ["empty"],
        });
        expect(model.get("validation-by", { nodeId: "g1" })?.valid).toBe(true);
        const warned = modelOf(undefined, {
            validator: () => ({ valid: true, reasons: ["looks odd"] }),
        });
        expect(warned.get("validation-by", { nodeId: "r1" })).toEqual({
            valid: true,
            reasons: ["looks odd"],
        });
        expect(
            modelOf(undefined, { validator: () => false }).is("query-valid"),
        ).toBe(false);
    });

    it("validates again only the touched rule and its ancestors (counted)", () => {
        const fieldValidator = vi.fn(() => true);
        const queryValidator = vi.fn((_node: QueryNode) => true);
        const model = modelOf(bigQuery(1000, 5), {
            fields: [
                { name: "firstName", validator: fieldValidator },
                { name: "age", datatype: "number", validator: fieldValidator },
            ],
            validator: queryValidator,
        });
        model.get("validation");
        expect(queryValidator).toHaveBeenCalledTimes(1005);
        expect(fieldValidator).toHaveBeenCalledTimes(1000);
        queryValidator.mockClear();
        fieldValidator.mockClear();
        model.run("rule.set-value", {
            ruleId: deepestRule(1000),
            value: [1, 2],
        });
        model.get("validation");
        expect(fieldValidator).toHaveBeenCalledTimes(1);
        expect(
            queryValidator.mock.calls.map(([node]) => node.id).sort(),
        ).toEqual(["g1", "g2", "g3", "g4", "g5", deepestRule(1000)].sort());
    });
});
