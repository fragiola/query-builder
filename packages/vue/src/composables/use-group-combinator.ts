import type { QueryBuilderTypes } from "@fragiola/query-builder";
import type { MaybeRefOrGetter } from "vue";
import { type ControlResult, useControl } from "./internal";

/** What a group's combinator control shows. */
export interface GroupCombinatorState<
    T extends QueryBuilderTypes = QueryBuilderTypes,
> {
    readonly combinator: T["combinator"];
    /** its options: the configured combinators */
    readonly combinators: readonly T["combinator"][];
    readonly disabled: boolean;
}

/**
 * The combinator control of a group (D10), on the app's own element (a select, a segmented
 * control): `{ state, props, set }`, `set(combinator)` running `group.set-combinator`. `groupId`
 * defaults to the enclosing `QueryBuilder.Group`.
 */
export function useGroupCombinator<
    T extends QueryBuilderTypes = QueryBuilderTypes,
>(
    groupId?: MaybeRefOrGetter<string | undefined>,
): ControlResult<GroupCombinatorState<T>, T["combinator"]> {
    return useControl(
        "combinator",
        groupId,
        (model, nodeId) => {
            const group = model.get("node-by", { id: nodeId });
            return {
                combinator: group?.type === "group" ? group.combinator : "",
                combinators: model.get("combinators"),
                disabled: model.is("node-disabled", { nodeId }),
            };
        },
        "group.set-combinator",
        "groupId",
        "combinator",
    );
}
