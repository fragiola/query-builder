import {
    ChangeDetectionStrategy,
    Component,
    computed,
    input,
} from "@angular/core";
import {
    type FieldOption,
    QUERY_BUILDER,
} from "@fragiola/query-builder-angular";
import { CHECKBOX } from "#/components/ui/checkbox";
import { FIELD_PARTS } from "#/components/ui/field";
import { flatOptions, optionLabel } from "../_kit/fields";
import * as styles from "./styles";
import { listOf, type ValueControl } from "./value";

// `in` on a select field: a checkbox per option, the value the checked options' values.
@Component({
    selector: "value-choices",
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: "contents" },
    imports: [QUERY_BUILDER, CHECKBOX, FIELD_PARTS],
    template: `
        @let state = control().state();
        <fieldset queryBuilderValue aria-label="Values" [class]="styles.choices">
            @for (option of options(); track option.value) {
                <div kitFieldChoice>
                    <button kitCheckbox [disabled]="state.disabled" [checked]="chosen().includes(option.value)"
                        (checkedChange)="toggle(option, $event)">
                        <span kitCheckboxIndicator></span>
                    </button>
                    <label kitFieldLabel>{{ label(option) }}</label>
                </div>
            }
        </fieldset>
    `,
})
export class ValueChoices {
    readonly control = input.required<ValueControl>();
    protected readonly styles = styles;
    protected readonly label = optionLabel;
    protected readonly chosen = computed(() =>
        listOf(this.control().state().value),
    );
    protected readonly options = computed(() =>
        flatOptions(this.control().state().options),
    );

    protected toggle(option: FieldOption, checked: boolean) {
        this.control().set(
            checked
                ? [...this.chosen(), option.value]
                : this.chosen().filter((each) => each !== option.value),
        );
    }
}
