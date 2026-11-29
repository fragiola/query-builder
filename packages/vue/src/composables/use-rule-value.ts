import type {
    Arity,
    FieldOption,
    FieldOptionGroup,
    JsonValue,
    QueryBuilderTypes,
    RuleControls,
    ValueEditor,
    ValueSource,
} from "@fragiola/query-builder";
import type { MaybeRefOrGetter } from "vue";
import { type ControlResult, useControl } from "./internal";

/** What a rule's value control shows. */
export interface RuleValueState {
    /** an array for the multi-value operators (two bounds, or a list) */
    readonly value: JsonValue;
    /** the control the field's datatype and the operator call for (`none` for a null check) */
    readonly editor: ValueEditor;
    /** how many values: 1, 2 for between, `n` for in, 0 for a null check */
    readonly arity: Arity;
    /** a select's options, or the fields a `field` value source may name */
    readonly options: readonly (FieldOption | FieldOptionGroup)[];
    /** where the value comes from: a value, or another field (`value` is its name) */
    readonly valueSource: ValueSource;
    readonly disabled: boolean;
    readonly invalid: boolean;
}

/**
 * The value control of a rule (D10), on the app's own element (an input, a select, two inputs
 * for a between): `{ state, props, set }`, `set(value)` running `rule.set-value`. Typing in it
 * re-renders this control only (H1): the rule, its other controls, its siblings and its ancestors
 * keep their render. `ruleId` (a value, a ref or a getter) defaults to the enclosing `QueryBuilder.Rule`.
 */
export function useRuleValue<T extends QueryBuilderTypes = QueryBuilderTypes>(
    ruleId?: MaybeRefOrGetter<string | undefined>,
): ControlResult<RuleValueState, JsonValue> {
    return useControl(
        "value",
        ruleId,
        (model, nodeId) => {
            const controls = model.get("rule-controls-by", {
                ruleId: nodeId,
            }) as RuleControls<T>;
            return {
                value: controls?.value ?? null,
                editor: controls?.editor ?? "none",
                arity: controls?.arity ?? 0,
                options: controls?.options ?? [],
                valueSource: controls?.valueSource ?? "value",
                disabled: !!controls?.disabled,
                invalid: !!controls?.invalid,
            };
        },
        "rule.set-value",
        "ruleId",
        "value",
    );
}
