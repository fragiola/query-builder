import { computed, onBeforeUnmount, onMounted, watch } from "vue";
import { has, useNodeId, useNodeSnapshot } from "../composables/internal";
import { useQueryBuilderContext } from "../context";
import {
    definePrimitive,
    type PrimitiveProps,
    type QueryBuilderComponent,
    type SlotFunction,
} from "../utils/primitive";
import { type RenderSlot, renderElement, toElement } from "../utils/render";

/** What a node's handle shows. */
export interface HandleState {
    readonly nodeId: string;
    /** it is the structure's tab stop (`tabindex="0"`, the roving focus, D8) */
    readonly tabStop: boolean;
    readonly disabled: boolean;
    /** its node is being dragged (with `dragAndDrop()`) */
    readonly dragging: boolean;
}

/** The props of `QueryBuilder.Handle`. */
export interface HandleProps extends PrimitiveProps {
    /** the node (default: the enclosing `QueryBuilder.Group` or `Rule`) */
    nodeId?: string | undefined;
}

/** The slots of `QueryBuilder.Handle`. */
export interface HandleSlots extends RenderSlot<HandleState> {
    /** its content (an icon); its accessible name is yours (`aria-label`) */
    default?: SlotFunction<HandleState>;
}

const none = () => ({});

/**
 * A node's handle (a `button`): the structure's roving focus lives on the handles (one tab stop
 * for the whole query, D8): Up and Down go to the previous and next node, Home and End to the first
 * and last, Left to the parent group, Right into a group. With `dragAndDrop()` it is what the
 * pointer drags, and Space grabs, the arrows move, Enter drops and Escape cancels.
 */
export const Handle: QueryBuilderComponent<HandleProps, HandleSlots> =
    definePrimitive<HandleProps, HandleSlots>(
        "Handle",
        ["nodeId", "as"],
        (props, { attrs, slots }) => {
            const id = useNodeId(() => props.nodeId);
            const { engine, store } = useQueryBuilderContext();
            const snapshot = useNodeSnapshot("handle", id, none);
            const state = computed<HandleState>(() => {
                const [attributes] = snapshot.value;
                return {
                    nodeId: id(),
                    tabStop: attributes.tabindex === 0,
                    disabled: has(attributes, "disabled"),
                    dragging: has(attributes, "dragging"),
                };
            });
            let element: HTMLElement | null = null;
            const ref = (value: unknown) => {
                element = toElement(value) ?? element;
            };
            const mounted = () => {
                // a node moved with the focus on its handle (a keyboard drop) keeps it in its new
                // place: its old handle went away in the same flush
                if (store.lost === id()) engine.run("focus", { nodeId: id() });
                // a node added from the keyboard gets the focus once its handle is there
                store.flush();
            };
            onMounted(mounted);
            // a handle given another node is that node's handle now
            watch(id, mounted, { flush: "post" });
            onBeforeUnmount(() => {
                if (element !== element?.ownerDocument.activeElement) return;
                // only for the flush unmounting it: a later mount takes nothing back
                const lost = id();
                store.lost = lost;
                queueMicrotask(() => {
                    if (store.lost === lost) store.lost = undefined;
                });
            });
            return () =>
                renderElement({
                    tag: "button",
                    as: props.as,
                    attrs,
                    render: slots.render,
                    state: state.value,
                    ref,
                    props: { type: "button", ...snapshot.value[0] },
                    children: () => slots.default?.(state.value),
                });
        },
    );
