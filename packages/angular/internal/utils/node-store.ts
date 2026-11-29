// From Vue (packages/vue/src/utils/node-store.ts, packages/react's in Vue's terms), in Angular's: the
// root's per-node subscriptions (D5). Each node has a version, a signal a part's computed reads, and only the versions of the nodes a change
// concerns move. A commit is walked from the root down only where a node changed: a node whose
// identity, place (its path) or inherited lock and mute changed is dirty, and so are the nodes it
// took out; every other part keeps its computed without reading anything. A view change of the
// engine moves the versions of the nodes whose view state may have changed: the tab stop it left and
// the one it took, and a drag's node, target group and target node before and after, plus the
// root's element (`""`). The query itself never enters Angular's reactivity.

import { signal, type WritableSignal } from "@angular/core";
import type {
    CommandEvent,
    QueryBuilderEngine,
    QueryNode,
} from "@fragiola/query-builder";

/** What the parts of one root read their changes from. */
export interface NodeStore {
    /** a node's version: read in a computed, it runs the computed again when the node may have changed */
    version(nodeId: string): number;
    /** a commit of the model: its dirty nodes' versions move */
    commit(event: CommandEvent): void;
    /** a view change of the engine: the versions of the nodes it may concern move */
    view(): void;
    /**
     * the engine's `flush` (a node waiting for its handle takes the focus), once for every handle
     * mounted in a tick: each flush looks the handles up, so a flush per mount of a 1,000-rule
     * query would read the document 1,000 times
     */
    flush(): void;
    /**
     * the node whose handle had the focus when it unmounted (a move remounts a node's parts): its
     * handle takes the focus back when it mounts again in the same flush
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
    const versions = new Map<string, WritableSignal<number>>();
    const touch = (nodeIds: Iterable<string | null | undefined>) => {
        for (const nodeId of new Set(nodeIds)) {
            const version = nodeId == null ? undefined : versions.get(nodeId);
            version?.update((value) => value + 1);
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
    let flushing = false;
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
    return {
        version(nodeId) {
            let version = versions.get(nodeId);
            if (!version) {
                version = signal(0);
                versions.set(nodeId, version);
            }
            return version();
        },
        commit({ before, after }) {
            walk(before, after, false);
            touch(dirty.splice(0));
        },
        view() {
            const next = viewed();
            touch([...last, ...next]);
            last = next;
        },
        flush() {
            if (flushing) return;
            flushing = true;
            queueMicrotask(() => {
                flushing = false;
                engine.adapter.flush();
            });
        },
    };
}
