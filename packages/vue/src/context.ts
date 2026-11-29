// The injections of the QueryBuilder primitives. The root's context never changes while its model
// and features stay (another model remounts what is inside the root): each part reads what it
// shows through a computed on its node's version in the store (D5), so a change re-renders only
// the parts whose value changed. The model's state is frozen data, never made reactive: only the
// store's per-node versions are refs.
import type {
    QueryBuilderEngine,
    QueryBuilderModel,
} from "@fragiola/query-builder";
import { type InjectionKey, inject } from "vue";
import type { NodeStore } from "./utils/node-store";

/**
 * The context of a `QueryBuilder.Root`: its model, its engine and the store its parts subscribe
 * to. The registry is erased here (a child cannot infer the root's types through injection): the
 * typed surface is each composable's type argument.
 */
export interface QueryBuilderContextValue {
    readonly model: QueryBuilderModel;
    readonly engine: QueryBuilderEngine;
    readonly store: NodeStore;
}

export const QueryBuilderKey: InjectionKey<QueryBuilderContextValue> =
    Symbol("QueryBuilder");

/** The node (a group or a rule) the parts below a `QueryBuilder.Group`, `Rule` or item belong to. */
export const NodeKey: InjectionKey<() => string> = Symbol("QueryBuilderNode");

/** @internal the enclosing root's context; throws outside one */
export function useQueryBuilderContext(): QueryBuilderContextValue {
    const context = inject(QueryBuilderKey, null);
    if (!context) {
        throw new Error("QueryBuilder parts must be inside QueryBuilder.Root");
    }
    return context;
}
