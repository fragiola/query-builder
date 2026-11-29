import { computed, type Signal } from "@angular/core";
import type {
    PartAttributes,
    QueryBuilderTypes,
} from "@fragiola/query-builder";
import {
    bindPart,
    has,
    injectHost,
} from "@fragiola/query-builder-angular/internal";
import { getter, type NodeIdInput } from "./internal";

/** What a group shows (`injectGroup`, `[queryBuilderGroup]`'s `state()`). */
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

/** What `injectGroup` gives: the group's state, and its element's attributes. */
export interface InjectGroupResult<
    T extends QueryBuilderTypes = QueryBuilderTypes,
> {
    readonly state: Signal<GroupState<T>>;
    readonly props: Signal<PartAttributes>;
}

/** The group part, on the directive's host or not. */
export function bindGroup(given: () => string | undefined, onHost: boolean) {
    const { nodeId, snapshot } = bindPart(
        "group",
        given,
        ({ model }, id) => {
            const group = model.get("node-by", { id });
            return {
                combinator: group?.type === "group" ? group.combinator : "",
                not: group?.type === "group" && !!group.not,
            };
        },
        undefined,
        onHost ? injectHost() : null,
        onHost,
    );
    const state = computed((): GroupState => {
        const [attributes, node] = snapshot();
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
    });
    return { nodeId, state, props: computed(() => snapshot()[0]) };
}

/**
 * A group's state and its element's attributes (`role="group"`, D8; the part attributes, D9), for
 * a component that shows a group's state. `groupId` (a value or a getter) defaults to the
 * enclosing node, else the root group. Call it in an injection context; what reads it renders
 * again only when what it shows changes, never for an edit inside.
 */
export function injectGroup<T extends QueryBuilderTypes = QueryBuilderTypes>(
    groupId?: NodeIdInput,
): InjectGroupResult<T> {
    const { state, props } = bindGroup(getter(groupId), false);
    return { state: state as Signal<GroupState<T>>, props };
}
