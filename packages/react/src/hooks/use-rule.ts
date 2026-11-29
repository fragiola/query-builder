import type { PartAttributes } from "@fragiola/query-builder";
import { has, useNodeId, useNodeSnapshot } from "./internal";

/** What a rule's element shows (`useRule`, `QueryBuilder.Rule`'s `className`/`style`/`render`). */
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
    readonly state: RuleState;
    readonly props: PartAttributes;
}

const none = () => ({});

/**
 * A rule's state and its element's attributes (D9), for a rule the app renders without
 * `QueryBuilder.Rule`. `ruleId` defaults to the enclosing node. Its controls are separate part
 * hooks (`useRuleField`, `useRuleValue`, …): editing a value re-renders the value control only.
 */
export function useRule(ruleId?: string): UseRuleResult {
    const nodeId = useNodeId(ruleId);
    const [props] = useNodeSnapshot("rule", nodeId, none);
    return {
        state: {
            nodeId,
            path: String(props["data-query-builder-path"] ?? ""),
            disabled: has(props, "disabled"),
            muted: has(props, "muted"),
            invalid: has(props, "invalid"),
        },
        props,
    };
}
