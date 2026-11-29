import type {
    Arity,
    FieldOption,
    FieldOptionGroup,
    JsonValue,
    ValueEditor,
    ValueSource,
} from "@fragiola/query-builder";
import {
    bindControl,
    type ControlResult,
    injectHost,
} from "@fragiola/query-builder-angular/internal";
import { getter, type NodeIdInput } from "./internal";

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

/** The value control, on the directive's host or not. */
export function bindRuleValue(
    given: () => string | undefined,
    onHost: boolean,
): ControlResult<RuleValueState, JsonValue> {
    return bindControl(
        "value",
        given,
        (model, ruleId) => {
            const controls = model.get("rule-controls-by", { ruleId });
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
        onHost ? injectHost() : null,
    );
}

/**
 * The value control of a rule (D10), for a component of the app's own (an input, a select, two
 * inputs for a between): `{ state, props, set }`, `set(value)` running `rule.set-value`. Typing
 * in it renders this control only (H1). `ruleId` (a value or a getter) defaults to the enclosing
 * `[queryBuilderRule]`. On an element, `[queryBuilderValue]` is the same control.
 */
export function injectRuleValue(
    ruleId?: NodeIdInput,
): ControlResult<RuleValueState, JsonValue> {
    return bindRuleValue(getter(ruleId), false);
}
