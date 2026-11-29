import { provide } from "vue";
import { useNodeId } from "../composables/internal";
import { type GroupState, useGroup } from "../composables/use-group";
import { NodeKey } from "../context";
import {
    definePrimitive,
    type PrimitiveProps,
    type QueryBuilderComponent,
    type SlotFunction,
} from "../utils/primitive";
import { type RenderSlot, renderElement } from "../utils/render";

/** The props of `QueryBuilder.Group`. */
export interface GroupProps extends PrimitiveProps {
    /** the group (default: the enclosing node, else the root group: pass it inside a `Rules`) */
    nodeId?: string | undefined;
}

/** The slots of `QueryBuilder.Group`. */
export interface GroupSlots extends RenderSlot<GroupState> {
    /** its header (combinator, not, the app's buttons) and its `QueryBuilder.Rules` */
    default?: SlotFunction<GroupState>;
}

/**
 * A group (`role="group"`, D8): its accessible name is the app's (`aria-label`, or
 * `aria-labelledby` its header), its state in `data-*` (`data-not`, `data-disabled`,
 * `data-muted`, `data-invalid`) and its place in `data-query-builder-path`. The parts inside it
 * (`Rules`, `Combinator`, `Not`, `Handle`) are its own. An edit inside it never re-renders it.
 */
export const Group: QueryBuilderComponent<GroupProps, GroupSlots> =
    definePrimitive<GroupProps, GroupSlots>(
        "Group",
        ["nodeId", "as"],
        (props, { attrs, slots }) => {
            // the node the parts inside belong to: from the props alone, never the node's state
            const nodeId = useNodeId(() => props.nodeId);
            provide(NodeKey, nodeId);
            const { state, props: attributes } = useGroup(nodeId);
            return () =>
                renderElement({
                    tag: "div",
                    as: props.as,
                    attrs,
                    render: slots.render,
                    state: state.value,
                    props: attributes.value,
                    children: () => slots.default?.(state.value),
                });
        },
    );
