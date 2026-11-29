// The root's per-node subscriptions (D5). A commit is walked from the root down only where a node
// changed: a node whose identity, place (its path) or inherited lock and mute changed is dirty,
// and only the parts of dirty nodes (and of the nodes it took out) are told; every other part
// keeps its snapshot without reading anything. A view change of the engine tells only the nodes
// whose view state may have changed: the tab stop it left and the one it took, and a drag's node,
// target group and target node before and after, plus the root's element.
import type {
    CommandEvent,
    QueryBuilderEngine,
    QueryNode,
} from "@fragiola/query-builder";

/** What the parts of one root subscribe to. */
export interface NodeStore {
    /** calls `listener` when what a node shows may have changed; returns its removal */
    subscribe(nodeId: string, listener: () => void): () => void;
    /** a key that changes whenever a node's parts may read something new */
    version(nodeId: string): string;
    /** a commit of the model: its dirty nodes' parts are told */
    commit(event: CommandEvent): void;
    /** a view change of the engine: the parts of the nodes it may concern are told */
    view(): void;
    /** every part is told (the subscriptions start after the first render) */
    refresh(): void;
    /**
     * the node whose handle had the focus when it unmounted (a move remounts a node's parts): its
     * handle takes the focus back when it mounts again in the same commit
     */
    lost?: string | undefined;
}

interface Drag {
    readonly nodeId: string;
    readonly targetId: string | null;
    readonly to: { readonly groupId: string } | null;
}

/** Makes the store of one root's engine. */
export function createNodeStore(engine: QueryBuilderEngine): NodeStore {
    const listeners = new Map<string, Set<() => void>>();
    const versions = new Map<string, number>();
    let views = 0;
    const touch = (nodeIds: Iterable<string | null | undefined>) => {
        const told = new Set(nodeIds);
        for (const nodeId of told) {
            if (nodeId == null) continue;
            versions.set(nodeId, (versions.get(nodeId) ?? 0) + 1);
            for (const listener of [...(listeners.get(nodeId) ?? [])]) {
                listener();
            }
        }
    };
    /** The nodes whose view state the engine holds now (a feature's reads included). */
    const viewed = () => {
        const drag = (engine.get as (key: string) => Drag | null | undefined)(
            "drag",
        );
        return [
            "",
            engine.get("active-node-id"),
            drag?.nodeId,
            drag?.targetId,
            drag?.to?.groupId,
        ];
    };
    let last = viewed();
    const dirty: string[] = [];
    const gone = (node: QueryNode) => {
        dirty.push(node.id);
        if (node.type === "group") node.rules.forEach(gone);
    };
    // `forced`: its place or an ancestor's lock or mute changed, so the whole subtree is dirty
    const walk = (
        before: QueryNode | undefined,
        after: QueryNode,
        forced: boolean,
    ) => {
        if (before === after && !forced) return;
        dirty.push(after.id);
        if (after.type !== "group") return;
        const previous = before?.type === "group" ? before.rules : [];
        const at = new Map(previous.map((node, index) => [node.id, index]));
        const cascade =
            forced ||
            before?.disabled !== after.disabled ||
            before?.muted !== after.muted;
        after.rules.forEach((child, index) => {
            const was = at.get(child.id);
            at.delete(child.id);
            walk(
                was === undefined ? undefined : previous[was],
                child,
                cascade || was !== index,
            );
        });
        // the children it no longer has: taken out, or moved (then dirty where they went too)
        for (const index of at.values()) gone(previous[index] as QueryNode);
    };
    const store: NodeStore = {
        subscribe(nodeId, listener) {
            const set = listeners.get(nodeId) ?? new Set();
            listeners.set(nodeId, set);
            set.add(listener);
            return () => {
                set.delete(listener);
                if (!set.size) listeners.delete(nodeId);
            };
        },
        version: (nodeId) => `${versions.get(nodeId) ?? 0}.${views}`,
        commit({ before, after }) {
            walk(before, after, false);
            touch(dirty.splice(0));
        },
        view() {
            const next = viewed();
            touch([...last, ...next]);
            last = next;
        },
        refresh() {
            views++;
            last = viewed();
            touch(listeners.keys());
        },
    };
    return store;
}
