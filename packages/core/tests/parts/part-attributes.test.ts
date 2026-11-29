import { describe, expect, it } from "vitest";
import { modelOf } from "../fixture";

const attributes = (
    model: ReturnType<typeof modelOf>,
    part: string,
    nodeId?: string,
) =>
    Object.fromEntries(
        Object.entries(
            model.get("part-attributes-by", { part: part as never, nodeId }),
        ).filter(([, value]) => value !== undefined),
    );

describe("part attributes (D9), from the model alone", () => {
    it("name every part, its node and its path, with the roles of D8", () => {
        const model = modelOf();
        expect(attributes(model, "root")).toEqual({
            "data-query-builder-part": "root",
        });
        expect(attributes(model, "group", "root")).toEqual({
            "data-query-builder-part": "group",
            role: "group",
            "data-node-id": "root",
            "data-query-builder-path": "/",
        });
        expect(attributes(model, "rules", "g1")).toEqual({
            "data-query-builder-part": "rules",
            role: "list",
            "data-node-id": "g1",
        });
        expect(attributes(model, "item", "r3")).toEqual({
            "data-query-builder-part": "item",
            role: "listitem",
            "data-node-id": "r3",
        });
        expect(attributes(model, "rule", "r3")).toEqual({
            "data-query-builder-part": "rule",
            "data-node-id": "r3",
            "data-query-builder-path": "/2/0",
        });
        // a group's empty state (Epic #26): its group's path, no role (beside the list)
        expect(attributes(model, "empty", "g1")).toEqual({
            "data-query-builder-part": "empty",
            "data-node-id": "g1",
            "data-query-builder-path": "/2",
        });
        expect(attributes(model, "empty", "root")).toEqual({
            "data-query-builder-part": "empty",
            "data-node-id": "root",
            "data-query-builder-path": "/",
        });
        expect(attributes(model, "handle", "r3")).toEqual({
            "data-query-builder-part": "handle",
            "data-node-id": "r3",
        });
        for (const part of [
            "combinator",
            "not",
            "field",
            "operator",
            "value-source",
            "value",
        ]) {
            expect(attributes(model, part, "r1")).toEqual({
                "data-query-builder-part": part,
                "data-node-id": "r1",
            });
        }
        expect(attributes(model, "drop-indicator")).toEqual({
            "data-query-builder-part": "drop-indicator",
        });
    });

    it("show boolean state present or absent: disabled, muted, invalid, not", () => {
        const model = modelOf(undefined, {
            fields: [
                { name: "firstName", validator: () => false },
                { name: "age", datatype: "number" },
                { name: "country", values: [{ value: "pt" }] },
            ],
        });
        model.run("group.set-not", { groupId: "g1", not: true });
        model.run("node.set-muted", { nodeId: "g1", muted: true });
        model.run("node.set-disabled", { nodeId: "g1", disabled: true });
        expect(attributes(model, "group", "g1")).toMatchObject({
            "data-not": "",
            "data-muted": "",
            "data-disabled": "",
        });
        expect(attributes(model, "rule", "r3")).toMatchObject({
            "data-muted": "",
            "data-disabled": "",
        });
        expect(attributes(model, "value", "r3")).toEqual({
            "data-query-builder-part": "value",
            "data-node-id": "r3",
            "data-disabled": "",
        });
        expect(attributes(model, "rule", "r1")).toMatchObject({
            "data-invalid": "",
        });
        expect(attributes(model, "rule", "r2")).not.toHaveProperty(
            "data-invalid",
        );
        expect(attributes(model, "rules", "g1")).not.toHaveProperty(
            "data-disabled",
        );
        expect(attributes(model, "empty", "g1")).toMatchObject({
            "data-disabled": "",
        });
    });
});
