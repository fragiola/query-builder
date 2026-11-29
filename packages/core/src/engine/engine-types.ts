// The engine's keys (D8, D9) and what it tells the app, typed together with the installed features'.
import type { Placement } from "../commands/command-types";
import type { PartAttributes, PartName } from "../parts/part-attributes";

/**
 * What the engine tells the app's live region, as data (no text): a structural command committed
 * (`kind` is its name: `rule.add`, `node.remove`, `node.move`, …), or a drag's step (`grab`,
 * `drag-over`, `drop`, `cancel`, from `dragAndDrop()`).
 */
export interface Announcement {
    readonly kind: string;
    readonly nodeId: string;
    /** where a drag would drop (`drag-over`) or dropped (`drop`); null over no valid target */
    readonly to?: Placement | null;
}

/** The engine's own actions: each one's payload. */
export interface EngineRunMap {
    /** focuses a node's handle and makes it the structure's tab stop */
    focus: { nodeId: string };
}

/** The engine's own reads: each one's payload and result. */
export interface EngineGetMap {
    /** the node whose handle is the structure's tab stop (the roving focus) */
    "active-node-id": { payload: undefined; result: string };
    /** a part's attributes with the view's state (the tab stop, the features') */
    "part-attributes-by": {
        payload: { part: PartName; nodeId?: string };
        result: PartAttributes;
    };
}

/** The engine's own questions: none yet (the verb is there for the features'). */
export type EngineIsMap = Record<never, never>;
