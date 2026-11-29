import { ChangeDetectionStrategy, Component, computed } from "@angular/core";
import {
    injectRuleValue,
    QUERY_BUILDER,
} from "@fragiola/query-builder-angular";
import { Input } from "#/components/atoms/fields";
import { FIELD_PARTS } from "#/components/ui/field";
import { SELECT } from "#/components/ui/select";
import { fieldLabel, flatOptions, optionLabel } from "../_kit/fields";
import { ORDER_FIELDS } from "./data";
import * as styles from "./styles";

// A select of the comparable fields for the `field` source, else the datatype's control.
@Component({
    selector: "value-editor",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER, Input, FIELD_PARTS, SELECT],
    template: `
        @let state = value.state();
        @if (state.editor === "select") {
            <ng-container kitSelect [items]="items()" [value]="text()"
                (valueChange)="$event !== null && value.set($event)">
                <button kitSelectTrigger queryBuilderValue [attr.aria-label]="byField() ? 'Compared field' : 'Value'"
                    [class]="styles.select">
                    <span kitSelectValue></span>
                </button>
                <kit-select-content>
                    @for (item of items(); track item.value) {
                        <div kitSelectItem [value]="item.value">{{ item.label }}</div>
                    }
                </kit-select-content>
            </ng-container>
        } @else if (state.editor !== "none") {
            <div kitField [class]="styles.value">
                <div kitFieldRow>
                    <div kitFieldBody>
                        <input kitInput queryBuilderValue aria-label="Value"
                            [type]="state.editor === 'checkbox' ? 'text' : state.editor"
                            [value]="text()" (valueChange)="type($event)" />
                    </div>
                </div>
            </div>
        }
    `,
})
export class ValueEditor {
    protected readonly styles = styles;
    protected readonly value = injectRuleValue();
    protected readonly byField = computed(
        () => this.value.state().valueSource === "field",
    );
    protected readonly text = computed(() =>
        String(this.value.state().value ?? ""),
    );
    // a comparable field is an option `{ value: name }`: its label is the app's
    protected readonly items = computed(() => {
        const options = flatOptions(this.value.state().options);
        return options.map((option) => ({
            value: String(option.value),
            label: this.byField()
                ? fieldLabel(ORDER_FIELDS, String(option.value))
                : optionLabel(option),
        }));
    });

    /** A number input gives text: the model holds a number. */
    protected type(text: string) {
        this.value.set(
            this.value.state().editor === "number" && text !== ""
                ? Number(text)
                : text,
        );
    }
}
