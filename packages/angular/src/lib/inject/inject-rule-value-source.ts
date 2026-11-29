import type { ValueSource } from "@fragiola/query-builder";
import {
    bindControl,
    type ControlResult,
    injectHost,
} from "@fragiola/query-builder-angular/internal";
import { getter, type NodeIdInput } from "./internal";

/** What a rule's value-source control shows. */
export interface RuleValueSourceState {
    /** a value, or another field */
    readonly valueSource: ValueSource;
    /** its options: the rule's field's value sources */
    readonly valueSources: readonly ValueSource[];
    readonly disabled: boolean;
}

/** The value-source control, on the directive's host or not. */
export function bindRuleValueSource(
    given: () => string | undefined,
    onHost: boolean,
): ControlResult<RuleValueSourceState, ValueSource> {
    return bindControl(
        "value-source",
        given,
        (model, ruleId) => {
            const controls = model.get("rule-controls-by", { ruleId });
            return {
                valueSource: controls?.valueSource ?? "value",
                valueSources: controls?.valueSources ?? [],
                disabled: !!controls?.disabled,
            };
        },
        "rule.set-value-source",
        "ruleId",
        "valueSource",
        onHost ? injectHost() : null,
    );
}

/**
 * The value-source control of a rule (D10): `{ state, props, set }`, `set(valueSource)` running
 * `rule.set-value-source` (a `field` source compares with another field, its value then a field
 * name). `ruleId` (a value or a getter) defaults to the enclosing `[queryBuilderRule]`. On an
 * element, `[queryBuilderValueSource]` is the same control.
 */
export function injectRuleValueSource(
    ruleId?: NodeIdInput,
): ControlResult<RuleValueSourceState, ValueSource> {
    return bindRuleValueSource(getter(ruleId), false);
}
