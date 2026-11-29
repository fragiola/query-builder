import { useNodeId, useNodeSnapshot } from "../composables/internal";
import {
    definePrimitive,
    type PrimitiveProps,
    type QueryBuilderComponent,
    type SlotFunction,
} from "../utils/primitive";
import { type RenderSlot, renderElement } from "../utils/render";

/** What a group's empty state shows. */
export interface EmptyState {
    /** the group */
    readonly nodeId: string;
}

/** The props of `QueryBuilder.Empty`. */
export interface EmptyProps extends PrimitiveProps {
    /** the group (default: the enclosing `QueryBuilder.Group`, else the root group) */
    nodeId?: string | undefined;
}

/** The slots of `QueryBuilder.Empty`. */
export interface EmptySlots extends RenderSlot<EmptyState> {
    /** what to show while the group has no children (a message, "Add rule"): yours */
    default?: SlotFunction<EmptyState>;
}

/**
 * A group's empty state (Epic #26): its default slot, only while the group has no children (the
 * root, for a query with no rules). It has no text or role of its own: the message and the actions
 * are the app's. Place it beside the group's `QueryBuilder.Rules`, never inside it, so the list
 * holds only its items. It reads only whether the group is empty: adding or removing a second
 * child, or editing a rule, renders it no more.
 */
export const Empty: QueryBuilderComponent<EmptyProps, EmptySlots> =
    definePrimitive<EmptyProps, EmptySlots>(
        "Empty",
        ["nodeId", "as"],
        (props, { attrs, slots }) => {
            const groupId = useNodeId(() => props.nodeId);
            const snapshot = useNodeSnapshot(
                "empty",
                groupId,
                ({ model }, id) => ({
                    // a group with no children (a rule's id shows nothing)
                    empty:
                        model.get("node-by", { id })?.type === "group" &&
                        model.get("group-children-ids-by", { groupId: id })
                            .length === 0,
                }),
            );
            return () => {
                const [attributes, { empty }] = snapshot.value;
                if (!empty) return null;
                const state: EmptyState = { nodeId: groupId() };
                return renderElement({
                    tag: "div",
                    as: props.as,
                    attrs,
                    render: slots.render,
                    state,
                    props: attributes,
                    children: () => slots.default?.(state),
                });
            };
        },
    );
