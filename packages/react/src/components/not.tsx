import type * as React from "react";
import { useControl } from "../hooks/internal";
import {
    type ButtonPrimitiveProps,
    useRenderElement,
} from "../utils/use-render";

/** What a group's negation toggle shows. */
export interface NotState {
    /** the group is negated */
    readonly not: boolean;
    readonly disabled: boolean;
}

/** The props of `QueryBuilder.Not`. */
export interface NotProps extends ButtonPrimitiveProps<NotState> {
    /** the group (default: the enclosing `QueryBuilder.Group`) */
    nodeId?: string | undefined;
    /** its label ("Not"): yours */
    children?: React.ReactNode;
}

/**
 * A group's negation as a toggle button (a `button` with `aria-pressed`): a press runs
 * `group.set-not`. Disabled with its group.
 */
export function Not(props: NotProps) {
    const { nodeId, children, ...rest } = props;
    const {
        state,
        props: control,
        set,
    } = useControl<NotState, boolean>(
        "not",
        nodeId,
        (model, id) => {
            const group = model.get("node-by", { id });
            return {
                not: group?.type === "group" && !!group.not,
                disabled: model.is("node-disabled", { nodeId: id }),
            };
        },
        "group.set-not",
        "groupId",
        "not",
    );
    return useRenderElement("button", rest, {
        state,
        props: {
            type: "button",
            ...control,
            "aria-pressed": state.not,
            onClick: () => set(!state.not),
            children,
        },
    });
}
