import {
    type GroupCombinatorState,
    useGroupCombinator,
} from "../composables/use-group-combinator";
import {
    definePrimitive,
    type PrimitiveProps,
    type QueryBuilderComponent,
    type SlotFunction,
} from "../utils/primitive";
import { type RenderSlot, renderElement } from "../utils/render";

/** The props of `QueryBuilder.Combinator`. */
export interface CombinatorProps extends PrimitiveProps {
    /** the group (default: the enclosing `QueryBuilder.Group`) */
    nodeId?: string | undefined;
}

/** The slots of `QueryBuilder.Combinator`. */
export interface CombinatorSlots extends RenderSlot<GroupCombinatorState> {
    /** its label: the combinator's name is yours to write (`v-slot="{ combinator }"`) */
    default?: SlotFunction<GroupCombinatorState>;
}

/**
 * A group's combinator as a button (a `button`): a press switches the group to the next configured
 * combinator (`and` → `or` → `and`). For a select or a segmented control of your own, use
 * `useGroupCombinator` on it instead. Disabled with its group.
 */
export const Combinator: QueryBuilderComponent<
    CombinatorProps,
    CombinatorSlots
> = definePrimitive<CombinatorProps, CombinatorSlots>(
    "Combinator",
    ["nodeId", "as"],
    (props, { attrs, slots }) => {
        const {
            state,
            props: control,
            set,
        } = useGroupCombinator(() => props.nodeId);
        const onClick = () => {
            const { combinators, combinator } = state.value;
            set(
                combinators[
                    (combinators.indexOf(combinator) + 1) % combinators.length
                ] as string,
            );
        };
        return () =>
            renderElement({
                tag: "button",
                as: props.as,
                attrs,
                render: slots.render,
                state: state.value,
                props: { type: "button", ...control.value, onClick },
                children: () => slots.default?.(state.value),
            });
    },
);
