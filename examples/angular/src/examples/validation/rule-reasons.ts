import {
    ChangeDetectionStrategy,
    Component,
    computed,
    input,
} from "@angular/core";
import {
    injectQueryBuilder,
    injectRule,
    injectRuleField,
    injectRuleOperator,
    injectRuleValue,
} from "@fragiola/query-builder-angular";
import { reasonLabel } from "./data";
import * as styles from "./styles";

// The rule's reasons. `injectRule` changes when the rule turns valid or invalid; a rule's reasons
// also follow its field, operator and value, so it reads those controls too (each changes only
// when its own state does), then reads the reasons from the model.
@Component({
    selector: "rule-reasons",
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <ul [id]="id()" data-testid="reasons" [class]="styles.reasons">
            @for (reason of reasons(); track reason) {
                <li>{{ label(reason) }}</li>
            }
        </ul>
    `,
})
export class RuleReasons {
    readonly id = input.required<string>();
    protected readonly styles = styles;
    protected readonly label = reasonLabel;
    private readonly qb = injectQueryBuilder();
    private readonly rule = injectRule();
    private readonly field = injectRuleField();
    private readonly operator = injectRuleOperator();
    private readonly value = injectRuleValue();
    protected readonly reasons = computed(() => {
        this.field.state();
        this.operator.state();
        this.value.state();
        const { invalid, nodeId } = this.rule.state();
        return invalid
            ? (this.qb.model().get("validation-by", { nodeId })?.reasons ?? [])
            : [];
    });
}
