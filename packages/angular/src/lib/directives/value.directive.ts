import { Directive, input, type Signal } from "@angular/core";
import type { JsonValue } from "@fragiola/query-builder";
import {
    bindRuleValue,
    type RuleValueState,
} from "../inject/inject-rule-value";

/**
 * A rule's value control (D10), on the app's own element (a select's trigger, an input): it
 * keeps the part's attributes and `disabled` on it, and gives its `state()` and `set(value)`
 * through `#c="queryBuilderValue"`; how the element holds its value is yours. `ruleId` defaults
 * to the enclosing `[queryBuilderRule]`.
 */
@Directive({ selector: "[queryBuilderValue]", exportAs: "queryBuilderValue" })
export class QueryBuilderValue {
    /** the rule (default: the enclosing `[queryBuilderRule]`) */
    readonly queryBuilderValue = input<string | undefined>(undefined);
    private readonly control = bindRuleValue(
        () => this.queryBuilderValue(),
        true,
    );
    /** what the control shows */
    readonly state: Signal<RuleValueState> = this.control.state;
    /** runs the control's command with a new value */
    readonly set: (value: JsonValue) => void = this.control.set;
}
