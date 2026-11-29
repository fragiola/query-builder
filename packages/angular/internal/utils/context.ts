// What a `[queryBuilderRoot]` shares with its parts, and a node's part (`[queryBuilderGroup]`,
// `[queryBuilderRule]`, an item) with the parts inside it. The root's model and engine are erased
// here (a child cannot infer the root's registry through injection): the typed surface is each
// injection function's type argument. The query never enters Angular's reactivity: only the
// store's per-node versions are signals (D5).
import { InjectionToken, inject, type Signal } from "@angular/core";
import type {
    QueryBuilderEngine,
    QueryBuilderModel,
} from "@fragiola/query-builder";
import type { NodeStore } from "./node-store";

/** One query builder: a model, the engine the root made of it and the store its parts read. */
export interface QueryBuilderInstance {
    readonly model: QueryBuilderModel;
    readonly engine: QueryBuilderEngine;
    readonly store: NodeStore;
}

/**
 * The context of a `[queryBuilderRoot]`: its instance, another one for another model or another
 * list of features (by their names), so every part reads the new one.
 */
export interface QueryBuilderContext {
    readonly instance: Signal<QueryBuilderInstance>;
}

/** the root's context */
export const QUERY_BUILDER_CONTEXT = new InjectionToken<QueryBuilderContext>(
    "QueryBuilder",
);

/** the node (a group or a rule) the parts inside a node's part belong to */
export const QUERY_BUILDER_NODE = new InjectionToken<() => string>(
    "QueryBuilderNode",
);

/** the enclosing root's context; throws outside one */
export function injectContext(): QueryBuilderContext {
    const context = inject(QUERY_BUILDER_CONTEXT, { optional: true });
    if (!context) {
        throw new Error("QueryBuilder parts must be inside [queryBuilderRoot]");
    }
    return context;
}

/**
 * the node a part is for: the one given (an empty one is none: a bare attribute), else
 * the enclosing node's (never the part's own: a group's parts provide it), else the root group
 */
export function injectNodeId(
    given: () => string | undefined,
    context = injectContext(),
): () => string {
    const enclosing = inject(QUERY_BUILDER_NODE, {
        optional: true,
        skipSelf: true,
    });
    return () =>
        given() || enclosing?.() || context.instance().model.get("query").id;
}
