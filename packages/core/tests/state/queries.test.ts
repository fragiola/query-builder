import { describe, expect, it } from "vitest";
import { modelOf } from "../fixture";

describe("the get keys", () => {
    it("read nodes, parents and paths", () => {
        const model = modelOf();
        expect(model.get("node-by", { id: "r3" })).toMatchObject({
            field: "country",
        });
        expect(model.get("node-by", { id: "nope" })).toBeUndefined();
        expect(model.get("node-parent-by", { nodeId: "r3" })?.id).toBe("g1");
        expect(model.get("node-parent-by", { nodeId: "root" })).toBeUndefined();
        expect(model.get("node-path-by", { nodeId: "root" })).toEqual([]);
        expect(model.get("node-path-by", { nodeId: "r3" })).toEqual([2, 0]);
        expect(model.get("node-path-by", { nodeId: "nope" })).toBeUndefined();
        expect(model.get("query").id).toBe("root");
    });

    it("keep a group's children ids while its ids stay the same (D5)", () => {
        const model = modelOf();
        const rootIds = model.get("group-children-ids-by", { groupId: "root" });
        const groupIds = model.get("group-children-ids-by", { groupId: "g1" });
        expect(rootIds).toEqual(["r1", "r2", "g1"]);
        model.run("rule.set-value", { ruleId: "r3", value: ["fr"] });
        model.run("group.set-not", { groupId: "g1", not: true });
        expect(model.get("group-children-ids-by", { groupId: "root" })).toBe(
            rootIds,
        );
        expect(model.get("group-children-ids-by", { groupId: "g1" })).toBe(
            groupIds,
        );
        model.run("rule.add", { groupId: "g1", id: "x" });
        expect(model.get("group-children-ids-by", { groupId: "root" })).toBe(
            rootIds,
        );
        expect(model.get("group-children-ids-by", { groupId: "g1" })).toEqual([
            "r3",
            "x",
        ]);
        expect(model.get("group-children-ids-by", { groupId: "r1" })).toEqual(
            [],
        );
    });

    it("list the commands with their JSON Schemas", () => {
        const commands = modelOf().get("commands");
        expect(commands.map((command) => command.name)).toEqual([
            "rule.add",
            "group.add",
            "rule.set-field",
            "rule.set-operator",
            "rule.set-value",
            "rule.set-value-source",
            "group.set-combinator",
            "group.set-not",
            "node.remove",
            "node.move",
            "node.clone",
            "node.group",
            "group.ungroup",
            "node.shift",
            "node.set-disabled",
            "node.set-muted",
            "batch",
        ]);
        expect(
            commands.find((command) => command.name === "node.move")
                ?.payloadSchema,
        ).toEqual({
            type: "object",
            properties: {
                nodeId: { type: "string", minLength: 1 },
                to: {
                    type: "object",
                    properties: {
                        groupId: { type: "string", minLength: 1 },
                        index: { type: "integer", minimum: 0 },
                    },
                    required: ["groupId", "index"],
                    additionalProperties: false,
                },
            },
            required: ["nodeId", "to"],
            additionalProperties: false,
        });
    });
});

describe("rule-controls-by (D10)", () => {
    it("gives each control its value and options, the editor and the arity", () => {
        const model = modelOf();
        expect(model.get("rule-controls-by", { ruleId: "r2" })).toEqual({
            disabled: false,
            invalid: false,
            field: {
                value: "age",
                options: [
                    "firstName",
                    "lastName",
                    "age",
                    "height",
                    "isMember",
                    "birthday",
                    "country",
                ],
            },
            operator: {
                value: ">",
                options: [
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
                ],
            },
            valueSource: { value: "value", options: ["value", "field"] },
            value: { value: 30, editor: "number", arity: 1, options: [] },
        });
        expect(
            model.get("rule-controls-by", { ruleId: "r3" })?.value,
        ).toMatchObject({
            editor: "multiselect",
            arity: "n",
            options: [
                { label: "None yet", options: [] },
                {
                    label: "Europe",
                    options: [{ value: "pt" }, { value: "fr" }],
                },
                { value: "br" },
            ],
        });
        model.run("rule.set-operator", { ruleId: "r2", operator: "between" });
        expect(
            model.get("rule-controls-by", { ruleId: "r2" })?.value,
        ).toMatchObject({ editor: "number", arity: 2 });
        model.run("rule.set-operator", { ruleId: "r2", operator: "null" });
        expect(
            model.get("rule-controls-by", { ruleId: "r2" })?.value,
        ).toMatchObject({ editor: "none", arity: 0 });
        expect(model.get("rule-controls-by", { ruleId: "g1" })).toBeUndefined();
    });

    it("offers the comparable fields for a field value source", () => {
        const model = modelOf();
        model.run("rule.set-value-source", {
            ruleId: "r2",
            valueSource: "field",
        });
        expect(model.get("rule-controls-by", { ruleId: "r2" })?.value).toEqual({
            value: "height",
            editor: "select",
            arity: 1,
            options: [{ value: "height" }],
        });
    });

    it("is disabled under a disabled group, invalid with a failing validator, the same object otherwise", () => {
        const model = modelOf(undefined, {
            fields: [
                { name: "firstName", validator: (rule) => rule.value !== "" },
                { name: "age", datatype: "number" },
                { name: "country", values: [{ value: "pt" }] },
            ],
        });
        const controls = model.get("rule-controls-by", { ruleId: "r1" });
        expect(controls?.invalid).toBe(false);
        model.run("rule.set-value", { ruleId: "r2", value: 1 });
        expect(model.get("rule-controls-by", { ruleId: "r1" })).toBe(controls);
        model.run("node.set-disabled", { nodeId: "root", disabled: true });
        expect(model.get("rule-controls-by", { ruleId: "r1" })?.disabled).toBe(
            true,
        );
        model.run("node.set-disabled", { nodeId: "root", disabled: false });
        model.run("rule.set-value", { ruleId: "r1", value: "" });
        expect(model.get("rule-controls-by", { ruleId: "r1" })).toMatchObject({
            invalid: true,
            disabled: false,
        });
    });
});
