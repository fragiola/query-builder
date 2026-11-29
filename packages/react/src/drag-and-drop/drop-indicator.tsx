import type {
    DragState,
    DropPosition,
} from "@fragiola/query-builder/drag-and-drop";
import { useNodeId, useNodeSnapshot } from "../hooks/internal";
import { type DivPrimitiveProps, useRenderElement } from "../utils/use-render";

/** What a drop indicator shows. */
export interface DropIndicatorState {
    /** where the drop lands, relative to the node: `before`, `after` or `inside` (null: no drop here, nothing rendered) */
    readonly position: DropPosition | null;
    /** the drop copies (the copy modifier is held) */
    readonly copy: boolean;
}

/** The props of `DropIndicator` (from `@fragiola/query-builder-react/drag-and-drop`). */
export interface DropIndicatorProps
    extends Omit<DivPrimitiveProps<DropIndicatorState>, "children"> {
    /** the node (default: the enclosing `QueryBuilder.Group` or `Rule`) */
    nodeId?: string | undefined;
}

/**
 * Where a drag would drop, beside or inside its node: put one inside each rule and group (after its
 * content, or positioned by your styles); it renders only while a drag's target is its node, with
 * `data-position` (`before`, `after`, `inside`) for your styles. It reads no layout: the engine
 * measured every node when the drag started (H6). Needs `dragAndDrop()` on the root.
 */
export function DropIndicator(props: DropIndicatorProps) {
    const { nodeId, ...rest } = props;
    const id = useNodeId(nodeId);
    const [attributes, drag] = useNodeSnapshot(
        "drop-indicator",
        id,
        ({ engine }) => {
            const state = (engine.get as (key: string) => DragState | null)(
                "drag",
            );
            return state?.targetId === id
                ? { position: state.position, copy: state.copy }
                : { position: null, copy: false };
        },
    );
    const element = useRenderElement("div", rest, {
        state: drag,
        props: {
            ...attributes,
            "aria-hidden": true,
            "data-position": drag.position,
            "data-copy": drag.copy ? "" : undefined,
        },
    });
    return drag.position ? element : null;
}
