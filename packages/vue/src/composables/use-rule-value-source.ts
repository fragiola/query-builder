import type {
    QueryBuilderTypes,
    RuleControls,
    ValueSource,
} from "@fragiola/query-builder";
import type { MaybeRefOrGetter } from "vue";
import { type ControlResult, useControl } from "./internal";

/** What a rule's value-source control shows. */
export interface RuleValueSourceState {
    /** a value, or another field */
    readonly valueSource: ValueSource;
    /** its options: the rule's field's value sources */
    readonly valueSources: readonly ValueSource[];
    readonly disabled: boolean;
}

/**
 * The value-source control of a rule (D10), on the app's own element: `{ state, props, set }`,
 * `set(valueSource)` running `rule.set-value-source` (a `field` source compares with another
 * field, its value then a field name). `ruleId` (a value, a ref or a getter) defaults to the enclosing `QueryBuilder.Rule`.
 */
export function useRuleValueSource<
    T extends QueryBuilderTypes = QueryBuilderTypes,
>(
    ruleId?: MaybeRefOrGetter<string | undefined>,
): ControlResult<RuleValueSourceState, ValueSource> {
    return useControl(
        "value-source",
        ruleId,
        (model, nodeId) => {
            const controls = model.get("rule-controls-by", {
                ruleId: nodeId,
            }) as RuleControls<T>;
            return {
                valueSource: controls?.valueSource ?? "value",
                valueSources: controls?.valueSources ?? [],
                disabled: !!controls?.disabled,
            };
        },
        "rule.set-value-source",
        "ruleId",
        "valueSource",
    );
}
