import { describe, expect, it } from "vitest";
import { modelOf } from "../fixture";

const ids = (model: ReturnType<typeof modelOf>, groupId: string) =>
    model.get("group-children-ids-by", { groupId });

describe("node.remove", () => {
    it("removes a node with its subtree, and forgets its ids", () => {
        const model = modelOf();
        expect(model.run("node.remove", { nodeId: "g1" })).toEqual({
            ok: true,
            value: { id: "g1" },
        });
        expect(ids(model, "root")).toEqual(["r1", "r2"]);
        expect(model.get("node-by", { id: "r3" })).toBeUndefined();
        expect(model.run("rule.add", { groupId: "root", id: "r3" }).ok).toBe(
            true,
        );
    });

    it("refuses the root group and a missing node", () => {
        const model = modelOf();
        expect(model.check("node.remove", { nodeId: "root" })).toEqual({
            ok: false,
            error: { code: "refused", message: "the root group stays" },
        });
        expect(model.check("node.remove", { nodeId: "x" })).toMatchObject({
            error: { code: "not_found" },
        });
    });
});

describe("node.move", () => {
    it("moves a node to its index once placed, in its group or another", () => {
        const model = modelOf();
        model.run("node.move", {
            nodeId: "r1",
            to: { groupId: "root", index: 2 },
        });
        expect(ids(model, "root")).toEqual(["r2", "g1", "r1"]);
        model.run("node.move", {
            nodeId: "r1",
            to: { groupId: "g1", index: 0 },
        });
        expect(ids(model, "g1")).toEqual(["r1", "r3"]);
        expect(model.get("node-parent-by", { nodeId: "r1" })?.id).toBe("g1");
        model.run("node.move", {
            nodeId: "g1",
            to: { groupId: "root", index: 0 },
        });
        expect(ids(model, "root")).toEqual(["g1", "r2"]);
        expect(model.get("node-path-by", { nodeId: "r3" })).toEqual([0, 1]);
    });

    it("never moves a node into itself or its subtree, nor the root", () => {
        const model = modelOf();
        model.run("group.add", { groupId: "g1", id: "inner" });
        expect(
            model.check("node.move", {
                nodeId: "g1",
                to: { groupId: "inner", index: 0 },
            }),
        ).toMatchObject({
            error: { code: "refused", path: "/to" },
        });
        expect(
            model.can("node.move", {
                nodeId: "g1",
                to: { groupId: "g1", index: 0 },
            }),
        ).toBe(false);
        expect(
            model.can("node.move", {
                nodeId: "root",
                to: { groupId: "g1", index: 0 },
            }),
        ).toBe(false);
        expect(
            model.can("node.move", {
                nodeId: "r1",
                to: { groupId: "r2", index: 0 },
            }),
        ).toBe(false);
    });

    it("respects maxLevels", () => {
        const model = modelOf(undefined, { maxLevels: 2 });
        model.run("group.add", { groupId: "root", id: "g2" });
        expect(
            model.check("node.move", {
                nodeId: "g2",
                to: { groupId: "g1", index: 0 },
            }),
        ).toMatchObject({
            error: { message: "more than 2 levels of groups" },
        });
        expect(
            model.can("node.move", {
                nodeId: "r1",
                to: { groupId: "g2", index: 0 },
            }),
        ).toBe(true);
    });
});

describe("node.clone", () => {
    it("copies a subtree with new ids right after the original, or where told", () => {
        const model = modelOf();
        expect(model.run("node.clone", { nodeId: "g1" })).toEqual({
            ok: true,
            value: { id: "id1" },
        });
        expect(ids(model, "root")).toEqual(["r1", "r2", "g1", "id1"]);
        expect(model.get("node-by", { id: "id1" })).toEqual({
            type: "group",
            id: "id1",
            combinator: "or",
            rules: [
                {
                    type: "rule",
                    id: "id2",
                    field: "country",
                    operator: "in",
                    value: ["pt", "br"],
                },
            ],
        });
        model.run("node.clone", {
            nodeId: "r1",
            to: { groupId: "g1", index: 0 },
        });
        expect(ids(model, "g1")).toEqual(["id3", "r3"]);
    });

    it("refuses the root and a target past maxLevels", () => {
        const model = modelOf(undefined, { maxLevels: 2 });
        expect(model.can("node.clone", { nodeId: "root" })).toBe(false);
        expect(
            model.can("node.clone", {
                nodeId: "g1",
                to: { groupId: "g1", index: 0 },
            }),
        ).toBe(false);
    });
});

describe("node.group", () => {
    it("wraps a node in a new group in its place, with its parent's combinator", () => {
        const model = modelOf();
        expect(model.run("node.group", { nodeId: "r2" })).toEqual({
            ok: true,
            value: { id: "id1" },
        });
        expect(ids(model, "root")).toEqual(["r1", "id1", "g1"]);
        expect(model.get("node-by", { id: "id1" })).toMatchObject({
            combinator: "and",
            rules: [{ id: "r2" }],
        });
        expect(model.get("node-parent-by", { nodeId: "r2" })?.id).toBe("id1");
        model.run("node.group", {
            nodeId: "g1",
            id: "outer",
            combinator: "or",
        });
        expect(model.get("node-path-by", { nodeId: "r3" })).toEqual([2, 0, 0]);
    });

    it("refuses the root, a taken id, an unknown combinator and passing maxLevels", () => {
        const model = modelOf(undefined, { maxLevels: 2 });
        expect(model.can("node.group", { nodeId: "root" })).toBe(false);
        expect(model.can("node.group", { nodeId: "r1", id: "r2" })).toBe(false);
        expect(
            model.can("node.group", { nodeId: "r1", combinator: "xor" }),
        ).toBe(false);
        expect(model.can("node.group", { nodeId: "r1" })).toBe(true);
        expect(model.can("node.group", { nodeId: "g1" })).toBe(false);
    });
});

describe("node.shift", () => {
    it("moves a node one place among its siblings, and out of its group past the ends", () => {
        const model = modelOf();
        model.run("node.shift", { nodeId: "r2", direction: "up" });
        expect(ids(model, "root")).toEqual(["r2", "r1", "g1"]);
        model.run("node.shift", { nodeId: "r2", direction: "down" });
        expect(ids(model, "root")).toEqual(["r1", "r2", "g1"]);
        model.run("node.shift", { nodeId: "r3", direction: "up" });
        expect(ids(model, "root")).toEqual(["r1", "r2", "r3", "g1"]);
        model.run("node.move", {
            nodeId: "r3",
            to: { groupId: "g1", index: 0 },
        });
        model.run("node.shift", { nodeId: "r3", direction: "down" });
        expect(ids(model, "root")).toEqual(["r1", "r2", "g1", "r3"]);
    });

    it("refuses past the root's ends", () => {
        const model = modelOf();
        expect(
            model.check("node.shift", { nodeId: "r1", direction: "up" }),
        ).toMatchObject({
            error: { code: "refused", message: '"r1" cannot shift up' },
        });
        expect(
            model.can("node.shift", { nodeId: "g1", direction: "down" }),
        ).toBe(false);
        expect(
            model.can("node.shift", { nodeId: "root", direction: "down" }),
        ).toBe(false);
    });
});

describe("node.set-disabled: the disabled cascade", () => {
    it("locks the node and its subtree: every edit under it is refused", () => {
        const model = modelOf();
        model.run("node.set-disabled", { nodeId: "g1", disabled: true });
        expect(model.is("node-disabled", { nodeId: "r3" })).toBe(true);
        expect(model.is("node-disabled", { nodeId: "r1" })).toBe(false);
        for (const [command, payload] of [
            ["rule.set-value", { ruleId: "r3", value: ["fr"] }],
            ["rule.set-field", { ruleId: "r3", field: "age" }],
            ["rule.add", { groupId: "g1" }],
            ["group.set-not", { groupId: "g1", not: true }],
            ["node.remove", { nodeId: "r3" }],
            ["node.remove", { nodeId: "g1" }],
            ["node.move", { nodeId: "r1", to: { groupId: "g1", index: 0 } }],
            ["node.move", { nodeId: "r3", to: { groupId: "root", index: 0 } }],
            ["node.set-muted", { nodeId: "r3", muted: true }],
            ["node.set-disabled", { nodeId: "r3", disabled: false }],
        ] as const) {
            expect(
                model.check(command, payload as never),
                command,
            ).toMatchObject({
                ok: false,
                error: { code: "refused" },
            });
        }
    });

    it("may be enabled again, unless an ancestor is disabled too", () => {
        const model = modelOf();
        model.run("node.set-disabled", { nodeId: "r3", disabled: true });
        model.run("node.set-disabled", { nodeId: "g1", disabled: true });
        expect(
            model.can("node.set-disabled", { nodeId: "r3", disabled: false }),
        ).toBe(false);
        model.run("node.set-disabled", { nodeId: "g1", disabled: false });
        expect(model.get("node-by", { id: "g1" })).not.toHaveProperty(
            "disabled",
        );
        expect(
            model.run("node.set-disabled", { nodeId: "r3", disabled: false })
                .ok,
        ).toBe(true);
        expect(model.can("rule.set-value", { ruleId: "r3", value: [] })).toBe(
            true,
        );
    });

    it("refuses edits of a disabled root's whole query", () => {
        const model = modelOf();
        model.run("node.set-disabled", { nodeId: "root", disabled: true });
        expect(model.can("rule.add", { groupId: "root" })).toBe(false);
        expect(model.can("rule.set-value", { ruleId: "r1", value: "x" })).toBe(
            false,
        );
        expect(
            model.can("node.set-disabled", { nodeId: "root", disabled: false }),
        ).toBe(true);
    });
});

describe("node.set-muted", () => {
    it("mutes a node and its subtree, and unmutes it", () => {
        const model = modelOf();
        model.run("node.set-muted", { nodeId: "g1", muted: true });
        expect(model.get("node-by", { id: "g1" })).toMatchObject({
            muted: true,
        });
        expect(model.is("node-muted", { nodeId: "r3" })).toBe(true);
        expect(model.is("node-muted", { nodeId: "r1" })).toBe(false);
        model.run("node.set-muted", { nodeId: "g1", muted: false });
        expect(model.is("node-muted", { nodeId: "r3" })).toBe(false);
        expect(model.get("node-by", { id: "g1" })).not.toHaveProperty("muted");
    });
});
