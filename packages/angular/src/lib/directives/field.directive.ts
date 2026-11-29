import { Directive, input, type Signal } from "@angular/core";
import {
    bindRuleField,
    type RuleFieldState,
} from "../inject/inject-rule-field";

/**
 * A rule's field control (D10), on the app's own element (a select's trigger, an input): it
 * keeps the part's attributes and `disabled` on it, and gives its `state()` and `set(value)`
 * through `#c="queryBuilderField"`; how the element holds its value is yours. `ruleId` defaults
 * to the enclosing `[queryBuilderRule]`.
 */
@Directive({ selector: "[queryBuilderField]", exportAs: "queryBuilderField" })
export class QueryBuilderField {
    /** the rule (default: the enclosing `[queryBuilderRule]`) */
    readonly queryBuilderField = input<string | undefined>(undefined);
    private readonly control = bindRuleField(
        () => this.queryBuilderField(),
        true,
    );
    /** what the control shows */
    readonly state: Signal<RuleFieldState> = this.control.state;
    /** runs the control's command with a new value */
    readonly set: (value: string) => void = this.control.set;
}
