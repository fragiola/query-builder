import type {
    PartAttributes,
    QueryBuilderTypes,
} from "@fragiola/query-builder";
import { has, useNodeId, useNodeSnapshot } from "./internal";

/** What a group shows (`useGroup`, `QueryBuilder.Group`'s `className`/`style`/`render`). */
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
    readonly state: GroupState<T>;
    readonly props: PartAttributes;
}

/**
 * A group's state and its element's attributes (`role="group"`, D8; the part attributes, D9), for
 * a group the app renders without `QueryBuilder.Group`. `groupId` defaults to the enclosing node,
 * else the root group. It re-renders only when what it shows changes, never for an edit inside.
 */
export function useGroup<T extends QueryBuilderTypes = QueryBuilderTypes>(
    groupId?: string,
): UseGroupResult<T> {
    const nodeId = useNodeId(groupId);
    const [props, node] = useNodeSnapshot("group", nodeId, ({ model }) => {
        const group = model.get("node-by", { id: nodeId });
        return {
            combinator: group?.type === "group" ? group.combinator : "",
            not: group?.type === "group" && !!group.not,
        };
    });
    const path = String(props["data-query-builder-path"] ?? "");
    return {
        state: {
            nodeId,
            path,
            level: path.split("/").length - (path === "/" ? 1 : 0),
            combinator: node.combinator,
            not: node.not,
            disabled: has(props, "disabled"),
            muted: has(props, "muted"),
            invalid: has(props, "invalid"),
        },
        props,
    };
}
