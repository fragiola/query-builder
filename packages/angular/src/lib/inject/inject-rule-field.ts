import type { QueryBuilderTypes } from "@fragiola/query-builder";
import {
    bindControl,
    type ControlResult,
    injectHost,
} from "@fragiola/query-builder-angular/internal";
import { getter, type NodeIdInput } from "./internal";

/** What a rule's field control shows. */
export interface RuleFieldState<
    T extends QueryBuilderTypes = QueryBuilderTypes,
> {
    readonly field: T["field"];
    /** its options: every configured field (their labels are the app's, in its config) */
    readonly fields: readonly T["field"][];
    readonly disabled: boolean;
}

/** The field control, on the directive's host or not. */
export function bindRuleField(
    given: () => string | undefined,
    onHost: boolean,
): ControlResult<RuleFieldState, string> {
    return bindControl(
        "field",
        given,
        (model, ruleId) => {
            const controls = model.get("rule-controls-by", { ruleId });
            return {
                field: controls?.field ?? "",
                fields: controls?.fields ?? [],
                disabled: !!controls?.disabled,
            };
        },
        "rule.set-field",
        "ruleId",
        "field",
        onHost ? injectHost() : null,
    );
}

/**
 * The field control of a rule (D10), for a component of the app's own: `{ state, props, set }`,
 * `set(field)` running `rule.set-field` (which resets the operator and the value to the field's
 * defaults). `ruleId` (a value or a getter) defaults to the enclosing `[queryBuilderRule]`. Call
 * it in an injection context; on an element, `[queryBuilderField]` is the same control.
 */
export function injectRuleField<
    T extends QueryBuilderTypes = QueryBuilderTypes,
>(ruleId?: NodeIdInput): ControlResult<RuleFieldState<T>, T["field"]> {
    return bindRuleField(getter(ruleId), false) as ControlResult<
        RuleFieldState<T>,
        T["field"]
    >;
}
