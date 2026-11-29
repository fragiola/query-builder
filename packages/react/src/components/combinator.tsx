import type { QueryBuilderTypes } from "@fragiola/query-builder";
import type * as React from "react";
import {
    type GroupCombinatorState,
    useGroupCombinator,
} from "../hooks/use-group-combinator";
import {
    type ButtonPrimitiveProps,
    useRenderElement,
} from "../utils/use-render";

/** The props of `QueryBuilder.Combinator`. */
export interface CombinatorProps<
    T extends QueryBuilderTypes = QueryBuilderTypes,
> extends ButtonPrimitiveProps<GroupCombinatorState<T>> {
    /** the group (default: the enclosing `QueryBuilder.Group`) */
    nodeId?: string | undefined;
    /** its label: the combinator's name is yours to write (`render` gets the state) */
    children?: React.ReactNode;
}

/**
 * A group's combinator as a button (a `button`): a press switches the group to the next configured
 * combinator (`and` → `or` → `and`). For a select or a segmented control of your own, use
 * `useGroupCombinator` on it instead. Disabled with its group.
 */
export function Combinator<T extends QueryBuilderTypes = QueryBuilderTypes>(
    props: CombinatorProps<T>,
) {
    const { nodeId, children, ...rest } = props;
    const { state, props: control, set } = useGroupCombinator<T>(nodeId);
    const { combinators, combinator } = state;
    return useRenderElement("button", rest, {
        state,
        props: {
            type: "button",
            ...control,
            onClick: () =>
                set(
                    combinators[
                        (combinators.indexOf(combinator) + 1) %
                            combinators.length
                    ] as T["combinator"],
                ),
            children,
        },
    });
}
