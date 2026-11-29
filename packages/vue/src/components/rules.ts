import type { QueryNode } from "@fragiola/query-builder";
import { defineComponent, h, provide } from "vue";
import { has, useNodeId, useNodeSnapshot } from "../composables/internal";
import { NodeKey } from "../context";
import { memoSlot, type SlotCall } from "../utils/memo-slot";
import {
    definePrimitive,
    type PrimitiveProps,
    type QueryBuilderComponent,
    type SlotFunction,
} from "../utils/primitive";
import { type RenderSlot, renderElement } from "../utils/render";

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
export interface RulesProps extends PrimitiveProps {
    /** the group (default: the enclosing `QueryBuilder.Group`) */
    nodeId?: string | undefined;
    /**
     * the attributes of every item element (`class`, `style`, …), merged under its own; `as`
     * replaces its element (a stable object: a new one renders every item again)
     */
    item?: Readonly<Record<string, unknown>> | undefined;
}

/** The slots of `QueryBuilder.Rules`. */
export interface RulesSlots extends RenderSlot<RulesState> {
    /**
     * renders a child (`v-slot="{ child }"`): called with each one, in order, inside its item
     * element (`role="listitem"`), and again only when the child is a new one or the slot changes
     * (a template's slot that reads only its scope is the same for the part's life)
     */
    default?: SlotFunction<{ child: QueryBuilderChild }>;
}

/** A child's item element: re-rendered by its own attributes, the slot called only when needed. */
const Item = defineComponent(
    (props: {
        nodeId: string;
        call: SlotCall<{ child: QueryBuilderChild }> | undefined;
        item: Readonly<Record<string, unknown>> | undefined;
    }) => {
        // the parts of an app's own rule element (`useRule()`) read their node from here too
        provide(NodeKey, () => props.nodeId);
        const snapshot = useNodeSnapshot(
            "item",
            () => props.nodeId,
            ({ model }, id) => ({
                id,
                type: model.get("node-by", { id })?.type ?? "rule",
            }),
        );
        return () => {
            const [attributes, child] = snapshot.value;
            const { as, ...attrs } = props.item ?? {};
            return renderElement({
                tag: "div",
                as: as as string | undefined,
                attrs,
                state: child,
                props: attributes,
                children: () => props.call?.({ child }),
            });
        };
    },
    { name: "QueryBuilderItem", props: ["nodeId", "call", "item"] },
);

/**
 * A group's children (`role="list"`, D8): each one in an item element (`role="listitem"`) with the
 * app's element inside, from the default slot. It re-renders only when the group's children change
 * (an add, a removal, a move), and then calls the slot for the new ones only: an edit inside a
 * child re-renders none of its siblings (H1, H5). You own the recursion: a child group renders its
 * own `QueryBuilder.Rules`.
 */
export const Rules: QueryBuilderComponent<RulesProps, RulesSlots> =
    definePrimitive<RulesProps, RulesSlots>(
        "Rules",
        ["nodeId", "item", "as"],
        (props, { attrs, slots }) => {
            const groupId = useNodeId(() => props.nodeId);
            const call = memoSlot<{ child: QueryBuilderChild }>(slots);
            const snapshot = useNodeSnapshot(
                "rules",
                groupId,
                ({ model }, id) => ({
                    ids: model.get("group-children-ids-by", { groupId: id }),
                }),
            );
            return () => {
                const [attributes, { ids }] = snapshot.value;
                const state: RulesState = {
                    nodeId: groupId(),
                    empty: ids.length === 0,
                    dropTarget: has(attributes, "drop-target"),
                };
                return renderElement({
                    tag: "div",
                    as: props.as,
                    attrs,
                    render: slots.render,
                    state,
                    props: {
                        ...attributes,
                        "data-empty": ids.length ? undefined : "",
                    },
                    children: () =>
                        ids.map((id) =>
                            h(Item, {
                                key: id,
                                nodeId: id,
                                call: call(),
                                item: props.item,
                            }),
                        ),
                });
            };
        },
    );
