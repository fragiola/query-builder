import type { QueryBuilderTypes } from "@fragiola/query-builder";
import {
    bindControl,
    type ControlResult,
    injectHost,
} from "@fragiola/query-builder-angular/internal";
import { getter, type NodeIdInput } from "./internal";

/** What a group's combinator control shows. */
export interface GroupCombinatorState<
    T extends QueryBuilderTypes = QueryBuilderTypes,
> {
    readonly combinator: T["combinator"];
    /** its options: the configured combinators */
    readonly combinators: readonly T["combinator"][];
    readonly disabled: boolean;
}

/** The combinator control, on the directive's host or not. */
export function bindGroupCombinator(
    given: () => string | undefined,
    onHost: boolean,
): ControlResult<GroupCombinatorState, string> {
    return bindControl(
        "combinator",
        given,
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
        onHost ? injectHost() : null,
    );
}

/**
 * The combinator control of a group (D10), for a select or a segmented control of the app's own:
 * `{ state, props, set }`, `set(combinator)` running `group.set-combinator` (`props`: the part's
 * attributes and `disabled`, for its element). `groupId` (a value or a getter) defaults to the
 * enclosing `[queryBuilderGroup]`. Call it in an injection context.
 */
export function injectGroupCombinator<
    T extends QueryBuilderTypes = QueryBuilderTypes,
>(
    groupId?: NodeIdInput,
): ControlResult<GroupCombinatorState<T>, T["combinator"]> {
    return bindGroupCombinator(getter(groupId), false) as ControlResult<
        GroupCombinatorState<T>,
        T["combinator"]
    >;
}
