// The part attributes (D9): what every element of a query builder carries, computed from the state
// alone (a server render and the first render before an engine have them), so every adapter spreads
// the same record. `data-query-builder-part` on every element, `data-query-builder-path` and
// `data-node-id` on the nodes (and on a group's `empty` state, Epic #26), boolean state present
// (`""`) or absent, and the roles of D8 (`empty` has none: it is beside the list, never in it).
import type { ModelCore } from "../commands/define";
import { flagged } from "../commands/rules";
import type { QueryNode } from "../document/query-types";
import type { Caches } from "../state/queries";
import { validateNode } from "../validation/validate-node";

/** The parts of a query builder. */
export type PartName =
    | "root"
    | "group"
    | "rules"
    | "empty"
    | "item"
    | "rule"
    | "handle"
    | "combinator"
    | "not"
    | "field"
    | "operator"
    | "value-source"
    | "value"
    | "drop-indicator";

/** An element's attributes: a value, or `undefined` for one left out. */
export type PartAttributes = Readonly<
    Record<string, string | number | undefined>
>;

/** A node's position from the root: `/` for the root, `/0/2` for its first child's third. */
export function pathOf(core: ModelCore, nodeId: string): string {
    const { nodes, parents } = core.store;
    let path = "";
    for (
        let id = nodeId, parentId = parents.get(id);
        parentId !== undefined;
        id = parentId, parentId = parents.get(id)
    ) {
        const parent = nodes.get(parentId);
        path = `/${parent?.type === "group" ? parent.rules.indexOf(nodes.get(id) as QueryNode) : -1}${path}`;
    }
    return path || "/";
}

const flag = (on: unknown) => (on ? "" : undefined);

/** The roles of D8: a group is a `group`, its children a `list` of `listitem`s. */
const ROLES: Partial<Record<PartName, string>> = {
    group: "group",
    rules: "list",
    item: "listitem",
};

/**
 * A part's attributes, for a node's parts given its id (`root` and `drop-indicator` take none;
 * `empty` takes its group's).
 */
export function partAttributes(
    core: ModelCore,
    caches: Caches,
    part: PartName,
    nodeId = "",
): PartAttributes {
    const node = core.store.nodes.get(nodeId);
    const isNode = part === "group" || part === "rule";
    return {
        "data-query-builder-part": part,
        role: ROLES[part],
        ...(node && {
            "data-node-id": nodeId,
            "data-disabled":
                part === "rules" || part === "item"
                    ? undefined
                    : flag(flagged(core, nodeId, "disabled")),
            ...(part === "empty" && {
                "data-query-builder-path": pathOf(core, nodeId),
            }),
            ...(isNode && {
                "data-query-builder-path": pathOf(core, nodeId),
                "data-muted": flag(flagged(core, nodeId, "muted")),
                "data-invalid": flag(
                    !validateNode(core, node, caches.validation).valid,
                ),
                "data-not": flag(node.type === "group" && node.not),
            }),
        }),
    };
}
