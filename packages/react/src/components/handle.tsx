import * as React from "react";
import { useQueryBuilderContext } from "../context";
import {
    has,
    useIsomorphicLayoutEffect,
    useNodeId,
    useNodeSnapshot,
} from "../hooks/internal";
import {
    type ButtonPrimitiveProps,
    useRenderElement,
} from "../utils/use-render";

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
export interface HandleProps extends ButtonPrimitiveProps<HandleState> {
    /** the node (default: the enclosing `QueryBuilder.Group` or `Rule`) */
    nodeId?: string | undefined;
    /** its content (an icon); its accessible name is yours (`aria-label`) */
    children?: React.ReactNode;
}

const none = () => ({});

/**
 * A node's handle (a `button`): the structure's roving focus lives on the handles (one tab stop
 * for the whole query, D8): Up and Down go to the previous and next node, Home and End to the first
 * and last, Left to the parent group, Right into a group. With `dragAndDrop()` it is what the
 * pointer drags, and Space grabs, the arrows move, Enter drops and Escape cancels.
 */
export function Handle(props: HandleProps) {
    const { nodeId, children, ...rest } = props;
    const id = useNodeId(nodeId);
    const { engine, store } = useQueryBuilderContext();
    // the engine's `tabindex` (the roving tab stop) is React's `tabIndex`
    const [{ tabindex, ...attributes }] = useNodeSnapshot("handle", id, none);
    const ref = React.useRef<HTMLElement>(null);
    useIsomorphicLayoutEffect(() => {
        // a node moved with the focus on its handle (a keyboard drop) keeps it in its new place
        if (store.lost === id) engine.run("focus", { nodeId: id });
        // a node added from the keyboard gets the focus once its handle is there
        engine.adapter.flush();
        const element = ref.current;
        return () => {
            if (element !== element?.ownerDocument.activeElement) return;
            // only for the commit unmounting it: a later mount takes nothing back
            store.lost = id;
            queueMicrotask(() => {
                if (store.lost === id) store.lost = undefined;
            });
        };
    }, [engine, store, id]);
    return useRenderElement("button", rest, {
        ref,
        state: {
            nodeId: id,
            tabStop: tabindex === 0,
            disabled: has(attributes, "disabled"),
            dragging: has(attributes, "dragging"),
        },
        props: { type: "button", ...attributes, tabIndex: tabindex, children },
    });
}
