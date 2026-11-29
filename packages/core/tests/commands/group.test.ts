import { describe, expect, it } from "vitest";
import { modelOf } from "../fixture";

describe("group.add", () => {
    it("adds an empty group with the first combinator, at the end or at an index", () => {
        const model = modelOf();
        expect(model.run("group.add", { groupId: "root" })).toEqual({
            ok: true,
            value: { id: "id1" },
        });
        expect(model.get("node-by", { id: "id1" })).toEqual({
            type: "group",
            id: "id1",
            combinator: "and",
            rules: [],
        });
        model.run("group.add", {
            groupId: "root",
            index: 0,
            id: "first",
            combinator: "or",
            not: true,
        });
        expect(model.get("node-by", { id: "first" })).toEqual({
            type: "group",
            id: "first",
            combinator: "or",
            not: true,
            rules: [],
        });
        expect(model.get("group-children-ids-by", { groupId: "root" })).toEqual(
            ["first", "r1", "r2", "g1", "id1"],
        );
    });

    it("refuses an unknown combinator, a rule as parent and more levels than maxLevels", () => {
        const model = modelOf(undefined, { maxLevels: 2 });
        expect(
            model.check("group.add", { groupId: "root", combinator: "xor" }),
        ).toMatchObject({
            error: { code: "refused", path: "/combinator" },
        });
        expect(model.check("group.add", { groupId: "r1" })).toMatchObject({
            error: { code: "not_found" },
        });
        // the root is level 1, g1 level 2
        expect(model.can("group.add", { groupId: "root" })).toBe(true);
        expect(model.check("group.add", { groupId: "g1" })).toEqual({
            ok: false,
            error: { code: "refused", message: "more than 2 levels of groups" },
        });
        expect(
            modelOf(undefined, { maxLevels: 1 }).can("group.add", {
                groupId: "root",
            }),
        ).toBe(false);
    });

    it("uses the configured combinators", () => {
        const model = modelOf(undefined, {
            combinators: ["all", "and", "or", "none"],
        });
        model.run("group.add", { groupId: "g1", id: "x" });
        expect(model.get("node-by", { id: "x" })).toMatchObject({
            combinator: "all",
        });
        expect(model.get("combinators")).toEqual(["all", "and", "or", "none"]);
    });
});

describe("group.set-combinator and group.set-not", () => {
    it("sets the combinator, and refuses one not configured", () => {
        const model = modelOf();
        model.run("group.set-combinator", {
            groupId: "root",
            combinator: "or",
        });
        expect(model.get("query").combinator).toBe("or");
        expect(
            model.check("group.set-combinator", {
                groupId: "root",
                combinator: "nand",
            }).ok,
        ).toBe(false);
    });

    it("negates a group and stops negating it, writing `not` only when true", () => {
        const model = modelOf();
        model.run("group.set-not", { groupId: "g1", not: true });
        expect(model.get("node-by", { id: "g1" })).toMatchObject({ not: true });
        model.run("group.set-not", { groupId: "g1", not: false });
        expect(model.get("node-by", { id: "g1" })).not.toHaveProperty("not");
    });
});

describe("group.ungroup", () => {
    it("puts the group's children in its place", () => {
        const model = modelOf();
        model.run("rule.add", { groupId: "g1", id: "r4" });
        expect(model.run("group.ungroup", { groupId: "g1" })).toEqual({
            ok: true,
            value: { id: "root" },
        });
        expect(model.get("group-children-ids-by", { groupId: "root" })).toEqual(
            ["r1", "r2", "r3", "r4"],
        );
        expect(model.get("node-by", { id: "g1" })).toBeUndefined();
        expect(model.get("node-parent-by", { nodeId: "r3" })?.id).toBe("root");
    });

    it("refuses a negated or muted group: its children in its place would mean something else", () => {
        const model = modelOf();
        model.run("group.set-not", { groupId: "g1", not: true });
        expect(model.check("group.ungroup", { groupId: "g1" })).toMatchObject({
            error: { code: "refused" },
        });
        model.run("group.set-not", { groupId: "g1", not: false });
        model.run("node.set-muted", { nodeId: "g1", muted: true });
        expect(model.can("group.ungroup", { groupId: "g1" })).toBe(false);
    });

    it("refuses the root group", () => {
        expect(
            modelOf().check("group.ungroup", { groupId: "root" }),
        ).toMatchObject({
            error: { code: "refused", message: "the root group stays" },
        });
    });
});
