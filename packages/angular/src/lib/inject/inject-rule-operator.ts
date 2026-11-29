import type { QueryBuilderTypes } from "@fragiola/query-builder";
import {
    bindControl,
    type ControlResult,
    injectHost,
} from "@fragiola/query-builder-angular/internal";
import { getter, type NodeIdInput } from "./internal";

/** What a rule's operator control shows. */
export interface RuleOperatorState<
    T extends QueryBuilderTypes = QueryBuilderTypes,
> {
    readonly operator: T["operator"];
    /** its options: the operators of the rule's field */
    readonly operators: readonly T["operator"][];
    readonly disabled: boolean;
}

/** The operator control, on the directive's host or not. */
export function bindRuleOperator(
    given: () => string | undefined,
    onHost: boolean,
): ControlResult<RuleOperatorState, string> {
    return bindControl(
        "operator",
        given,
        (model, ruleId) => {
            const controls = model.get("rule-controls-by", { ruleId });
            return {
                operator: controls?.operator ?? "",
                operators: controls?.operators ?? [],
                disabled: !!controls?.disabled,
            };
        },
        "rule.set-operator",
        "ruleId",
        "operator",
        onHost ? injectHost() : null,
    );
}

/**
 * The operator control of a rule (D10), for a component of the app's own: `{ state, props, set }`,
 * `set(operator)` running `rule.set-operator`. `ruleId` (a value or a getter) defaults to the
 * enclosing `[queryBuilderRule]`. On an element, `[queryBuilderOperator]` is the same control.
 */
export function injectRuleOperator<
    T extends QueryBuilderTypes = QueryBuilderTypes,
>(ruleId?: NodeIdInput): ControlResult<RuleOperatorState<T>, T["operator"]> {
    return bindRuleOperator(getter(ruleId), false) as ControlResult<
        RuleOperatorState<T>,
        T["operator"]
    >;
}
