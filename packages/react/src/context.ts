import type {
    QueryBuilderEngine,
    QueryBuilderModel,
} from "@fragiola/query-builder";
import * as React from "react";
import type { NodeStore } from "./utils/node-store";

/**
 * The context of a `QueryBuilder.Root`: its model, its engine and the store its parts subscribe
 * to. The registry is erased here (a child cannot infer the root's types through context): the
 * typed surface is each hook's type argument.
 */
export interface QueryBuilderContextValue {
    readonly model: QueryBuilderModel;
    readonly engine: QueryBuilderEngine;
    readonly store: NodeStore;
}

export const QueryBuilderContext =
    React.createContext<QueryBuilderContextValue | null>(null);

/** The node (a group or a rule) the parts below a `QueryBuilder.Group` or `Rule` belong to. */
export const NodeContext = React.createContext<string | undefined>(undefined);

/** @internal the enclosing root's context; throws outside one */
export function useQueryBuilderContext(): QueryBuilderContextValue {
    const context = React.useContext(QueryBuilderContext);
    if (!context) {
        throw new Error("QueryBuilder parts must be inside QueryBuilder.Root");
    }
    return context;
}
