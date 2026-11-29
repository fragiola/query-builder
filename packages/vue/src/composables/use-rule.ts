import type { PartAttributes } from "@fragiola/query-builder";
import { type ComputedRef, computed, type MaybeRefOrGetter } from "vue";
import { has, useNodeId, useNodeSnapshot } from "./internal";

/** What a rule's element shows (`useRule`, `QueryBuilder.Rule`'s `render` slot). */
export interface RuleState {
    readonly nodeId: string;
    /** its place from the root: `/0/2` */
    readonly path: string;
    /** it or an ancestor is disabled: it refuses edits */
    readonly disabled: boolean;
    /** it or an ancestor is muted: the formats leave it out */
    readonly muted: boolean;
    readonly invalid: boolean;
}

/** What `useRule` gives: the rule's state, and the attributes of its element. */
export interface UseRuleResult {
    readonly state: ComputedRef<RuleState>;
    readonly props: ComputedRef<PartAttributes>;
}

const none = () => ({});

/**
 * A rule's state and its element's attributes (D9), for a rule the app renders without
 * `QueryBuilder.Rule`. `ruleId` (a value, a ref or a getter) defaults to the enclosing node. Its
 * controls are separate composables (`useRuleField`, `useRuleValue`, …): editing a value
 * re-renders the value control only.
 */
export function useRule(
    ruleId?: MaybeRefOrGetter<string | undefined>,
): UseRuleResult {
    const nodeId = useNodeId(ruleId);
    const snapshot = useNodeSnapshot("rule", nodeId, none);
    const props = computed(() => snapshot.value[0]);
    return {
        state: computed(() => ({
            nodeId: nodeId(),
            path: String(props.value["data-query-builder-path"] ?? ""),
            disabled: has(props.value, "disabled"),
            muted: has(props.value, "muted"),
            invalid: has(props.value, "invalid"),
        })),
        props,
    };
}
