import { computed, type Signal } from "@angular/core";
import type { PartAttributes } from "@fragiola/query-builder";
import {
    bindPart,
    has,
    injectHost,
} from "@fragiola/query-builder-angular/internal";
import { getter, type NodeIdInput } from "./internal";

/** What a rule's element shows (`injectRule`, `[queryBuilderRule]`'s `state()`). */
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

/** What `injectRule` gives: the rule's state, and its element's attributes. */
export interface InjectRuleResult {
    readonly state: Signal<RuleState>;
    readonly props: Signal<PartAttributes>;
}

const none = () => ({});

/** The rule part, on the directive's host or not. */
export function bindRule(given: () => string | undefined, onHost: boolean) {
    const { nodeId, snapshot } = bindPart(
        "rule",
        given,
        none,
        undefined,
        onHost ? injectHost() : null,
        onHost,
    );
    const props = computed(() => snapshot()[0]);
    const state = computed(
        (): RuleState => ({
            nodeId: nodeId(),
            path: String(props()["data-query-builder-path"] ?? ""),
            disabled: has(props(), "disabled"),
            muted: has(props(), "muted"),
            invalid: has(props(), "invalid"),
        }),
    );
    return { nodeId, state, props };
}

/**
 * A rule's state and its element's attributes (D9), for a component that shows a rule's state.
 * `ruleId` (a value or a getter) defaults to the enclosing node. Its controls are separate
 * (`[queryBuilderField]`, `injectRuleValue`, …): editing a value renders the value control only.
 */
export function injectRule(ruleId?: NodeIdInput): InjectRuleResult {
    const { state, props } = bindRule(getter(ruleId), false);
    return { state, props };
}
