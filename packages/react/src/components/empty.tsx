import type * as React from "react";
import { useNodeId, useNodeSnapshot } from "../hooks/internal";
import { type DivPrimitiveProps, useRenderElement } from "../utils/use-render";

/** What a group's empty state shows. */
export interface EmptyState {
    /** the group */
    readonly nodeId: string;
}

/** The props of `QueryBuilder.Empty`. */
export interface EmptyProps extends DivPrimitiveProps<EmptyState> {
    /** the group (default: the enclosing `QueryBuilder.Group`, else the root group) */
    nodeId?: string | undefined;
    /** what to show while the group has no children (a message, "Add rule"): yours */
    children?: React.ReactNode;
}

/**
 * A group's empty state (Epic #26): its children, only while the group has no children (the root,
 * for a query with no rules). It has no text, element content or role of its own: the message and
 * the actions are the app's. Place it beside the group's `QueryBuilder.Rules`, never inside it, so
 * the list holds only its items. It reads only whether the group is empty: adding or removing a
 * second child, or editing a rule, renders it no more.
 */
export function Empty(props: EmptyProps) {
    const { nodeId, children, ...rest } = props;
    const groupId = useNodeId(nodeId);
    const [attributes, { empty }] = useNodeSnapshot(
        "empty",
        groupId,
        ({ model }) => ({
            // a group with no children (a rule's id shows nothing)
            empty:
                model.get("node-by", { id: groupId })?.type === "group" &&
                model.get("group-children-ids-by", { groupId }).length === 0,
        }),
    );
    const element = useRenderElement("div", rest, {
        state: { nodeId: groupId },
        props: { ...attributes, children },
    });
    return empty ? element : null;
}
