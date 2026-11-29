import { useControl } from "../composables/internal";
import {
    definePrimitive,
    type PrimitiveProps,
    type QueryBuilderComponent,
    type SlotFunction,
} from "../utils/primitive";
import { type RenderSlot, renderElement } from "../utils/render";

/** What a group's negation toggle shows. */
export interface NotState {
    /** the group is negated */
    readonly not: boolean;
    readonly disabled: boolean;
}

/** The props of `QueryBuilder.Not`. */
export interface NotProps extends PrimitiveProps {
    /** the group (default: the enclosing `QueryBuilder.Group`) */
    nodeId?: string | undefined;
}

/** The slots of `QueryBuilder.Not`. */
export interface NotSlots extends RenderSlot<NotState> {
    /** its label ("Not"): yours */
    default?: SlotFunction<NotState>;
}

/**
 * A group's negation as a toggle button (a `button` with `aria-pressed`): a press runs
 * `group.set-not`. Disabled with its group.
 */
export const Not: QueryBuilderComponent<NotProps, NotSlots> = definePrimitive<
    NotProps,
    NotSlots
>("Not", ["nodeId", "as"], (props, { attrs, slots }) => {
    const {
        state,
        props: control,
        set,
    } = useControl<NotState, boolean>(
        "not",
        () => props.nodeId,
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
    const onClick = () => set(!state.value.not);
    return () =>
        renderElement({
            tag: "button",
            as: props.as,
            attrs,
            render: slots.render,
            state: state.value,
            props: {
                type: "button",
                ...control.value,
                "aria-pressed": state.value.not,
                onClick,
            },
            children: () => slots.default?.(state.value),
        });
});
