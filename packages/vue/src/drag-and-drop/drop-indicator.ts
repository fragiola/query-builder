import type {
    DragState,
    DropPosition,
} from "@fragiola/query-builder/drag-and-drop";
import { useNodeId, useNodeSnapshot } from "../composables/internal";
import {
    definePrimitive,
    type PrimitiveProps,
    type QueryBuilderComponent,
} from "../utils/primitive";
import { type RenderSlot, renderElement } from "../utils/render";

/** What a drop indicator shows. */
export interface DropIndicatorState {
    /** where the drop lands, relative to the node: `before`, `after` or `inside` (null: no drop here, nothing rendered) */
    readonly position: DropPosition | null;
    /** the drop copies (the copy modifier is held) */
    readonly copy: boolean;
}

/** The props of `DropIndicator` (from `@fragiola/query-builder-vue/drag-and-drop`). */
export interface DropIndicatorProps extends PrimitiveProps {
    /** the node (default: the enclosing `QueryBuilder.Group` or `Rule`) */
    nodeId?: string | undefined;
}

/** The slots of `DropIndicator`. */
export type DropIndicatorSlots = RenderSlot<DropIndicatorState>;

/**
 * Where a drag would drop, beside or inside its node: put one inside each rule and group (after its
 * content, or positioned by your styles); it renders only while a drag's target is its node, with
 * `data-position` (`before`, `after`, `inside`) for your styles. It reads no layout: the engine
 * measured every node when the drag started (H6). Needs `dragAndDrop()` on the root.
 */
export const DropIndicator: QueryBuilderComponent<
    DropIndicatorProps,
    DropIndicatorSlots
> = definePrimitive<DropIndicatorProps, DropIndicatorSlots>(
    "DropIndicator",
    ["nodeId", "as"],
    (props, { attrs, slots }) => {
        const id = useNodeId(() => props.nodeId);
        const snapshot = useNodeSnapshot(
            "drop-indicator",
            id,
            ({ engine }, nodeId) => {
                const state = (engine.get as (key: string) => DragState | null)(
                    "drag",
                );
                return state?.targetId === nodeId
                    ? { position: state.position, copy: state.copy }
                    : { position: null, copy: false };
            },
        );
        return () => {
            const [attributes, drag] = snapshot.value;
            return drag.position
                ? renderElement({
                      tag: "div",
                      as: props.as,
                      attrs,
                      render: slots.render,
                      state: drag,
                      props: {
                          ...attributes,
                          "aria-hidden": true,
                          "data-position": drag.position,
                          "data-copy": drag.copy ? "" : undefined,
                      },
                  })
                : null;
        };
    },
);
