import { Directive, input, type Signal } from "@angular/core";
import type { ValueSource } from "@fragiola/query-builder";
import {
    bindRuleValueSource,
    type RuleValueSourceState,
} from "../inject/inject-rule-value-source";

/**
 * A rule's value source control (D10), on the app's own element (a select's trigger, an input): it
 * keeps the part's attributes and `disabled` on it, and gives its `state()` and `set(value)`
 * through `#c="queryBuilderValueSource"`; how the element holds its value is yours. `ruleId` defaults
 * to the enclosing `[queryBuilderRule]`.
 */
@Directive({
    selector: "[queryBuilderValueSource]",
    exportAs: "queryBuilderValueSource",
})
export class QueryBuilderValueSource {
    /** the rule (default: the enclosing `[queryBuilderRule]`) */
    readonly queryBuilderValueSource = input<string | undefined>(undefined);
    private readonly control = bindRuleValueSource(
        () => this.queryBuilderValueSource(),
        true,
    );
    /** what the control shows */
    readonly state: Signal<RuleValueSourceState> = this.control.state;
    /** runs the control's command with a new value */
    readonly set: (value: ValueSource) => void = this.control.set;
}
