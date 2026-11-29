// The model's live state: the frozen root group, an index of every node by id and of every node's
// parent id, kept up to date by each edit in O(depth) (D5). An edit copies only the path from the
// node to the root; every other node keeps its identity. While a command runs, every write is
// logged so a refusal (a batch's later command, a dry run) puts everything back.
import type { Group, QueryNode } from "../document/query-types";

/** The live state: the root, the node index and the parent index. */
export interface Store {
    root: Group;
    readonly nodes: Map<string, QueryNode>;
    readonly parents: Map<string, string>;
    /** the undo steps of the command running, when one runs */
    log?: (() => void)[];
}

/** `Object.freeze`, short: the minifier renames it where `Object.freeze` stays as is. */
export const freeze = Object.freeze;

/** The ids of each `rules` array, kept for every array an edit carries over (D5). */
export const childIds = new WeakMap<readonly QueryNode[], readonly string[]>();

/** The ids of a group's children: the same array as long as the ids are the same. */
export function childIdsOf(group: Group): readonly string[] {
    let ids = childIds.get(group.rules);
    if (!ids) {
        ids = freeze(group.rules.map((node) => node.id));
        childIds.set(group.rules, ids);
    }
    return ids;
}

function write<V>(store: Store, map: Map<string, V>, key: string, value?: V) {
    const had = map.has(key);
    const before = map.get(key) as V;
    store.log?.push(() => (had ? map.set(key, before) : map.delete(key)));
    if (value === undefined) map.delete(key);
    else map.set(key, value);
}

/** A frozen copy of a node with some fields changed (`undefined` removes one). */
export function withFields<N extends QueryNode>(
    node: N,
    fields: Partial<Record<keyof N, unknown>>,
): N {
    const copy: Record<string, unknown> = { ...node, ...fields };
    for (const key in fields) {
        if (copy[key] === undefined) delete copy[key];
    }
    return freeze(copy) as N;
}

/** A group with other rules (an edit that changes which children it has). */
const withRules = (group: Group, rules: QueryNode[]) =>
    withFields(group, { rules: freeze(rules) });

/**
 * Puts `node` where the node with its id is, copying its ancestors up to the root: depth + 1 nodes
 * visited, each ancestor's children ids carried over (they did not change).
 */
export function replace(store: Store, node: QueryNode): void {
    let child = node;
    for (;;) {
        const before = store.nodes.get(child.id) as QueryNode;
        write(store, store.nodes, child.id, child);
        const parentId = store.parents.get(child.id);
        if (parentId === undefined) {
            store.root = child as Group;
            return;
        }
        const parent = store.nodes.get(parentId) as Group;
        const rules = parent.rules.slice();
        rules[rules.indexOf(before)] = child;
        const next = withRules(parent, rules);
        const ids = childIds.get(parent.rules);
        if (ids) childIds.set(next.rules, ids);
        child = next;
    }
}

/** Indexes (or forgets) a subtree: each node by id, each child's parent. */
function index(store: Store, node: QueryNode, parentId: string, add: boolean) {
    write(store, store.nodes, node.id, add ? node : undefined);
    write(store, store.parents, node.id, add ? parentId : undefined);
    if (node.type === "group") {
        for (const child of node.rules) index(store, child, node.id, add);
    }
}

/**
 * Inserts `node` in a group at `at` (its index once inserted, at most the end; default the end);
 * `known` keeps a moved subtree's index.
 */
export function insert(
    store: Store,
    groupId: string,
    at: number | undefined,
    node: QueryNode,
    known = false,
): void {
    const group = store.nodes.get(groupId) as Group;
    const rules = group.rules.slice();
    rules.splice(at ?? rules.length, 0, node);
    if (known) write(store, store.parents, node.id, groupId);
    else index(store, node, groupId, true);
    replace(store, withRules(group, rules));
}

/** Takes a node out of its parent; `keep` keeps its subtree indexed (a move). */
export function detach(store: Store, nodeId: string, keep = false): void {
    const node = store.nodes.get(nodeId) as QueryNode;
    const group = store.nodes.get(store.parents.get(nodeId) as string) as Group;
    if (!keep) index(store, node, group.id, false);
    replace(
        store,
        withRules(
            group,
            group.rules.filter((child) => child !== node),
        ),
    );
}

/** The ids from a node's parent up to the root. */
export function ancestorIds(store: Store, nodeId: string): string[] {
    const ids: string[] = [];
    for (
        let id = store.parents.get(nodeId);
        id !== undefined;
        id = store.parents.get(id)
    ) {
        ids.push(id);
    }
    return ids;
}
