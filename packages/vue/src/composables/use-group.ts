import type {
    PartAttributes,
    QueryBuilderTypes,
} from "@fragiola/query-builder";
import { type ComputedRef, computed, type MaybeRefOrGetter } from "vue";
import { has, useNodeId, useNodeSnapshot } from "./internal";

/** What a group shows (`useGroup`, `QueryBuilder.Group`'s `render` slot). */
export interface GroupState<T extends QueryBuilderTypes = QueryBuilderTypes> {
    readonly nodeId: string;
    /** its place from the root: `/` for the root, `/0/2` */
    readonly path: string;
    /** how deep it is: 1 for the root */
    readonly level: number;
    readonly combinator: T["combinator"];
    readonly not: boolean;
    /** it or an ancestor is disabled: it refuses edits */
    readonly disabled: boolean;
    /** it or an ancestor is muted: the formats leave it out */
    readonly muted: boolean;
    readonly invalid: boolean;
}

/** What `useGroup` gives: the group's state, and the attributes of its element. */
export interface UseGroupResult<
    T extends QueryBuilderTypes = QueryBuilderTypes,
> {
    readonly state: ComputedRef<GroupState<T>>;
    readonly props: ComputedRef<PartAttributes>;
}

/**
 * A group's state and its element's attributes (`role="group"`, D8; the part attributes, D9), for
 * a group the app renders without `QueryBuilder.Group`. `groupId` (a value, a ref or a getter)
 * defaults to the enclosing node, else the root group. What reads it re-renders only when what it
 * shows changes, never for an edit inside.
 */
export function useGroup<T extends QueryBuilderTypes = QueryBuilderTypes>(
    groupId?: MaybeRefOrGetter<string | undefined>,
): UseGroupResult<T> {
    const nodeId = useNodeId(groupId);
    const snapshot = useNodeSnapshot("group", nodeId, ({ model }, id) => {
        const group = model.get("node-by", { id });
        return {
            combinator: group?.type === "group" ? group.combinator : "",
            not: group?.type === "group" && !!group.not,
        };
    });
    const props = computed(() => snapshot.value[0]);
    return {
        state: computed(() => {
            const [attributes, node] = snapshot.value;
            const path = String(attributes["data-query-builder-path"] ?? "");
            return {
                nodeId: nodeId(),
                path,
                level: path.split("/").length - (path === "/" ? 1 : 0),
                combinator: node.combinator,
                not: node.not,
                disabled: has(attributes, "disabled"),
                muted: has(attributes, "muted"),
                invalid: has(attributes, "invalid"),
            };
        }),
        props,
    };
}
