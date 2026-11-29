import type { QueryNode } from "@fragiola/query-builder";
import * as React from "react";
import { NodeContext } from "../context";
import { has, useNodeId, useNodeSnapshot } from "../hooks/internal";
import { MemoCall } from "../utils/memo-call";
import {
    type DivPrimitiveProps,
    type PrimitiveProps,
    useRenderElement,
} from "../utils/use-render";

/** A child of a group, as `QueryBuilder.Rules` gives it: the same object while it is the same node. */
export interface QueryBuilderChild {
    readonly id: string;
    readonly type: QueryNode["type"];
}

/** What a group's list of children shows. */
export interface RulesState {
    /** the group */
    readonly nodeId: string;
    readonly empty: boolean;
    /** a drag would drop into this group (with `dragAndDrop()`) */
    readonly dropTarget: boolean;
}

/** What each child's item element shows. */
export type ItemState = QueryBuilderChild;

/** The props of `QueryBuilder.Rules`. */
export interface RulesProps extends DivPrimitiveProps<RulesState> {
    /** the group (default: the enclosing `QueryBuilder.Group`) */
    nodeId?: string | undefined;
    /**
     * renders a child: called with each one, in order, inside its item element (`role="listitem"`).
     * Called again only when the function or the child changes: pass a stable function
     * (`useCallback`, or one declared outside the component) so that an edit calls no child again
     */
    children: (child: QueryBuilderChild) => React.ReactNode;
    /** the props of every item element: `className`, `style`, `render`, … (a stable object) */
    item?: Omit<PrimitiveProps<ItemState>, "ref"> | undefined;
}

/**
 * A group's children (`role="list"`, D8): each one in an item element (`role="listitem"`) with the
 * app's element inside, from `children`. It re-renders only when the group's children change (an
 * add, a removal, a move), and then calls `children` for the new ones only: an edit inside a
 * child re-renders none of its siblings (H1, H5). You own the recursion: a child group renders its
 * own `QueryBuilder.Rules`.
 */
export function Rules(props: RulesProps) {
    const { nodeId, children, item, ...rest } = props;
    const groupId = useNodeId(nodeId);
    const [attributes, { ids }] = useNodeSnapshot(
        "rules",
        groupId,
        ({ model }) => ({
            ids: model.get("group-children-ids-by", { groupId }),
        }),
    );
    return useRenderElement("div", rest, {
        state: {
            nodeId: groupId,
            empty: ids.length === 0,
            dropTarget: has(attributes, "drop-target"),
        },
        props: {
            ...attributes,
            "data-empty": ids.length ? undefined : "",
            children: ids.map((id) => (
                <Item key={id} nodeId={id} render={children} item={item} />
            )),
        },
    });
}

interface ItemProps {
    nodeId: string;
    render: (child: QueryBuilderChild) => React.ReactNode;
    item: Omit<PrimitiveProps<ItemState>, "ref"> | undefined;
}

/** A child's item element: re-rendered by its own attributes, its child called only when needed. */
const Item = React.memo(function Item({ nodeId, render, item }: ItemProps) {
    const [attributes, child] = useNodeSnapshot(
        "item",
        nodeId,
        ({ model }) => ({
            id: nodeId,
            type: model.get("node-by", { id: nodeId })?.type ?? "rule",
        }),
    );
    const element = useRenderElement("div", item ?? {}, {
        state: child,
        props: {
            ...attributes,
            children: <MemoCall render={render} arg={child} />,
        },
    });
    // the parts of an app's own rule element (`useRule(child.id)`) read their node from here too
    return (
        <NodeContext.Provider value={nodeId}>{element}</NodeContext.Provider>
    );
});
