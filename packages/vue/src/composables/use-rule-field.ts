import type { QueryBuilderTypes, RuleControls } from "@fragiola/query-builder";
import type { MaybeRefOrGetter } from "vue";
import { type ControlResult, useControl } from "./internal";

/** What a rule's field control shows. */
export interface RuleFieldState<
    T extends QueryBuilderTypes = QueryBuilderTypes,
> {
    readonly field: T["field"];
    /** its options: every configured field (their labels are the app's, in its config) */
    readonly fields: readonly T["field"][];
    readonly disabled: boolean;
}

/**
 * The field control of a rule (D10), on the app's own element (a select, a combobox):
 * `{ state, props, set }`, `set(field)` running `rule.set-field` (which resets the operator and
 * the value to the field's defaults). `ruleId` (a value, a ref or a getter) defaults to the enclosing `QueryBuilder.Rule`.
 */
export function useRuleField<T extends QueryBuilderTypes = QueryBuilderTypes>(
    ruleId?: MaybeRefOrGetter<string | undefined>,
): ControlResult<RuleFieldState<T>, T["field"]> {
    return useControl(
        "field",
        ruleId,
        (model, nodeId) => {
            const controls = model.get("rule-controls-by", {
                ruleId: nodeId,
            }) as RuleControls<T>;
            return {
                field: controls?.field,
                fields: controls?.fields ?? [],
                disabled: !!controls?.disabled,
            };
        },
        "rule.set-field",
        "ruleId",
        "field",
    );
}
