// The model's deterministic work counts (AGENTS.md, Hot paths H1 and H5): an edit touches the path
// from its node to the root and nothing else; every other node, and every children ids array whose
// ids did not change, keeps its identity.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Group, QueryNode } from "../../src/index";
import { bigQuery, deepestRule, modelOf } from "../fixture";

afterEach(() => {
    vi.restoreAllMocks();
});

/** Every node of a query, by id. */
function nodesOf(root: Group): Map<string, QueryNode> {
    const all = new Map<string, QueryNode>();
    const visit = (node: QueryNode) => {
        all.set(node.id, node);
        if (node.type === "group") node.rules.forEach(visit);
    };
    visit(root);
    return all;
}

/** The node ids looked up in the model's node index while `action` runs. */
function lookups(action: () => void): Set<string> {
    const keys = new Map<Map<unknown, unknown>, Set<string>>();
    const get = Map.prototype.get;
    vi.spyOn(Map.prototype, "get").mockImplementation(function (
        this: Map<unknown, unknown>,
        key: unknown,
    ) {
        if (typeof key === "string") {
            let seen = keys.get(this);
            if (!seen) {
                seen = new Set();
                keys.set(this, seen);
            }
            seen.add(key);
        }
        return get.call(this, key);
    });
    action();
    vi.restoreAllMocks();
    // the node index: the map that holds the most entries among those read
    return (
        [...keys.entries()].sort((a, b) => b[0].size - a[0].size)[0]?.[1] ??
        new Set()
    );
}

describe("H1: one value in a 1,000-rule, depth-5 query", () => {
    it("visits depth + 1 nodes, and keeps every other node and children ids array identical", () => {
        const model = modelOf(bigQuery(1000, 5));
        const groups = ["g1", "g2", "g3", "g4", "g5"];
        const before = nodesOf(model.get("query"));
        const idsBefore = new Map(
            groups.map((groupId) => [
                groupId,
                model.get("group-children-ids-by", { groupId }),
            ]),
        );
        const touched = lookups(() => {
            model.run("rule.set-value", {
                ruleId: deepestRule(1000),
                value: [5, 6],
            });
        });
        expect([...touched].sort()).toEqual(
            [...groups, deepestRule(1000)].sort(),
        );
        const after = nodesOf(model.get("query"));
        const changed = [...after]
            .filter(([id, node]) => before.get(id) !== node)
            .map(([id]) => id);
        expect(changed.sort()).toEqual([...groups, deepestRule(1000)].sort());
        for (const groupId of groups) {
            expect(model.get("group-children-ids-by", { groupId })).toBe(
                idsBefore.get(groupId),
            );
        }
    });
});

describe("H5: adding or removing a rule", () => {
    it("keeps every sibling rule identical, and changes only the parent's children ids", () => {
        const model = modelOf(bigQuery(1000, 5));
        const before = nodesOf(model.get("query"));
        const rootIds = model.get("group-children-ids-by", { groupId: "g1" });
        model.run("rule.add", { groupId: "g3", id: "new" });
        model.run("node.remove", { nodeId: "r450" });
        const after = nodesOf(model.get("query"));
        const changed = [...after]
            .filter(([id, node]) => before.get(id) !== node)
            .map(([id]) => id);
        expect(changed.sort()).toEqual(["g1", "g2", "g3", "new"]);
        expect(model.get("group-children-ids-by", { groupId: "g1" })).toBe(
            rootIds,
        );
    });
});
