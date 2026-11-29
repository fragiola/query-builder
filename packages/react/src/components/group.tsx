import type { QueryBuilderTypes } from "@fragiola/query-builder";
import type * as React from "react";
import { NodeContext } from "../context";
import { type GroupState, useGroup } from "../hooks/use-group";
import { type DivPrimitiveProps, useRenderElement } from "../utils/use-render";

/** The props of `QueryBuilder.Group`. */
export interface GroupProps<T extends QueryBuilderTypes = QueryBuilderTypes>
    extends DivPrimitiveProps<GroupState<T>> {
    /** the group (default: the enclosing node, else the root group: pass it inside a `Rules`) */
    nodeId?: string | undefined;
    /** its header (combinator, not, the app's buttons) and its `QueryBuilder.Rules` */
    children?: React.ReactNode;
}

/**
 * A group (`role="group"`, D8): its accessible name is the app's (`aria-label`, or
 * `aria-labelledby` its header), its state in `data-*` (`data-not`, `data-disabled`,
 * `data-muted`, `data-invalid`) and its place in `data-query-builder-path`. The parts inside it
 * (`Rules`, `Combinator`, `Not`, `Handle`) are its own. An edit inside it never re-renders it.
 */
export function Group<T extends QueryBuilderTypes = QueryBuilderTypes>(
    props: GroupProps<T>,
) {
    const { nodeId, children, ...rest } = props;
    const { state, props: attributes } = useGroup<T>(nodeId);
    const element = useRenderElement("div", rest, {
        state,
        props: { ...attributes, children },
    });
    return (
        <NodeContext.Provider value={state.nodeId}>
            {element}
        </NodeContext.Provider>
    );
}
