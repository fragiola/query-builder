import { Directive, input, type Signal } from "@angular/core";
import {
    bindRuleOperator,
    type RuleOperatorState,
} from "../inject/inject-rule-operator";

/**
 * A rule's operator control (D10), on the app's own element (a select's trigger, an input): it
 * keeps the part's attributes and `disabled` on it, and gives its `state()` and `set(value)`
 * through `#c="queryBuilderOperator"`; how the element holds its value is yours. `ruleId` defaults
 * to the enclosing `[queryBuilderRule]`.
 */
@Directive({
    selector: "[queryBuilderOperator]",
    exportAs: "queryBuilderOperator",
})
export class QueryBuilderOperator {
    /** the rule (default: the enclosing `[queryBuilderRule]`) */
    readonly queryBuilderOperator = input<string | undefined>(undefined);
    private readonly control = bindRuleOperator(
        () => this.queryBuilderOperator(),
        true,
    );
    /** what the control shows */
    readonly state: Signal<RuleOperatorState> = this.control.state;
    /** runs the control's command with a new value */
    readonly set: (value: string) => void = this.control.set;
}
