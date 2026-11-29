import { ChangeDetectionStrategy, Component, computed } from "@angular/core";
import {
    injectRuleOperator,
    QUERY_BUILDER,
} from "@fragiola/query-builder-angular";
import { SELECT } from "#/components/ui/select";
import { operatorLabel } from "../_kit/fields";
import * as styles from "./styles";

// A rule's operator control: the operators of its field, the words the app's.
@Component({
    selector: "operator-select",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER, SELECT],
    template: `
        <ng-container kitSelect [items]="items()" [value]="operator.state().operator"
            (valueChange)="$event && operator.set($event)">
            <button kitSelectTrigger queryBuilderOperator aria-label="Operator" [class]="styles.select">
                <span kitSelectValue></span>
            </button>
            <kit-select-content>
                @for (name of operator.state().operators; track name) {
                    <div kitSelectItem [value]="name">{{ label(name) }}</div>
                }
            </kit-select-content>
        </ng-container>
    `,
})
export class OperatorSelect {
    protected readonly styles = styles;
    protected readonly label = operatorLabel;
    protected readonly operator = injectRuleOperator();
    protected readonly items = computed(() =>
        this.operator.state().operators.map((operator) => ({
            value: operator,
            label: operatorLabel(operator),
        })),
    );
}
