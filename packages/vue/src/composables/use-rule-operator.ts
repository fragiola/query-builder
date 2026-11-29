import type { QueryBuilderTypes, RuleControls } from "@fragiola/query-builder";
import type { MaybeRefOrGetter } from "vue";
import { type ControlResult, useControl } from "./internal";

/** What a rule's operator control shows. */
export interface RuleOperatorState<
    T extends QueryBuilderTypes = QueryBuilderTypes,
> {
    readonly operator: T["operator"];
    /** its options: the operators of the rule's field */
    readonly operators: readonly T["operator"][];
    readonly disabled: boolean;
}

/**
 * The operator control of a rule (D10), on the app's own element: `{ state, props, set }`,
 * `set(operator)` running `rule.set-operator`. `ruleId` defaults to the enclosing
 * `QueryBuilder.Rule` (a value, a ref or a getter).
 */
export function useRuleOperator<
    T extends QueryBuilderTypes = QueryBuilderTypes,
>(
    ruleId?: MaybeRefOrGetter<string | undefined>,
): ControlResult<RuleOperatorState<T>, T["operator"]> {
    return useControl(
        "operator",
        ruleId,
        (model, nodeId) => {
            const controls = model.get("rule-controls-by", {
                ruleId: nodeId,
            }) as RuleControls<T>;
            return {
                operator: controls?.operator,
                operators: controls?.operators ?? [],
                disabled: !!controls?.disabled,
            };
        },
        "rule.set-operator",
        "ruleId",
        "operator",
    );
}
