// The rules every command shares (D3): what a payload's id names, what a disabled subtree refuses,
// how deep groups may nest, which ids and combinators are free to use. `can` and `check` run the
// same reducers, so they ask the same rules.
import type { Group, QueryNode } from "../document/query-types";
import { ancestorIds } from "../state/store";
import type { CommandError } from "./command-types";
import { fail, type ModelCore } from "./define";

/** A command's failure. */
export type Failure = { readonly ok: false; readonly error: CommandError };

/** Whether a helper's answer is a failure. */
export const isFailure = (value: unknown): value is Failure =>
    (value as Failure | undefined)?.ok === false;

/** A refusal: a rule of the domain forbids it. */
export const refuse = (message: string, path?: string) =>
    fail("refused", message, path);

/**
 * Whether a node or one of its ancestors carries a flag: `disabled` (a disabled group locks its
 * subtree), `muted` (a muted group is left out of the formats with its subtree).
 */
export const flagged = (
    core: ModelCore,
    nodeId: string,
    flag: "disabled" | "muted",
) =>
    [nodeId, ...ancestorIds(core.store, nodeId)].some(
        (id) => core.store.nodes.get(id)?.[flag],
    );

/** A node's parent group (the root has none). */
export const parentOf = (core: ModelCore, nodeId: string) =>
    core.store.nodes.get(core.store.parents.get(nodeId) ?? "") as
        | Group
        | undefined;

/**
 * The node an id names, of the type asked, when it may be edited: not under a disabled node
 * (`fromParent`: only its ancestors count, for enabling it again).
 */
export function editable<K extends QueryNode["type"]>(
    core: ModelCore,
    nodeId: string,
    type?: K,
    fromParent?: boolean,
): Extract<QueryNode, { type: K }> | Failure {
    const node = core.store.nodes.get(nodeId);
    if (!node || (type && node.type !== type)) {
        return fail("not_found", `no ${type ?? "node"} "${nodeId}"`);
    }
    const lockedBy = fromParent ? core.store.parents.get(nodeId) : nodeId;
    return lockedBy !== undefined && flagged(core, lockedBy, "disabled")
        ? refuse(`"${nodeId}" is disabled`)
        : (node as Extract<QueryNode, { type: K }>);
}

/** How many levels of groups a node holds (a rule none, an empty group one). */
const heightOf = (node: QueryNode): number =>
    node.type === "rule" ? 0 : 1 + Math.max(0, ...node.rules.map(heightOf));

/** Why a subtree may not go in a group: no such group, a disabled one, past `maxLevels`. */
export function unplaceable(
    core: ModelCore,
    node: QueryNode,
    groupId: string,
): Failure | undefined {
    const group = editable(core, groupId, "group");
    if (isFailure(group)) return group;
    const max = core.options.maxLevels ?? Infinity;
    // the root group is level 1
    return ancestorIds(core.store, groupId).length + 1 + heightOf(node) > max
        ? refuse(`more than ${max} levels of groups`)
        : undefined;
}

/** A new node's id (the payload's, else a fresh one), or the refusal of one already taken. */
export function newId(core: ModelCore, id?: string): string | Failure {
    const next = id ?? core.createId();
    return core.store.nodes.has(next)
        ? refuse(`"${next}" is taken`, "/id")
        : next;
}

/** Why a combinator may not be used: the model does not have it. */
export const unknownCombinator = (core: ModelCore, combinator: string) =>
    core.config.combinators.includes(combinator)
        ? undefined
        : refuse(`"${combinator}" is not a combinator`, "/combinator");
