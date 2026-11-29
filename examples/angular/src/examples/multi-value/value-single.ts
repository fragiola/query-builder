import {
    ChangeDetectionStrategy,
    Component,
    computed,
    input,
} from "@angular/core";
import { QUERY_BUILDER } from "@fragiola/query-builder-angular";
import { Input } from "#/components/atoms/fields";
import { FIELD_PARTS } from "#/components/ui/field";
import { SELECT } from "#/components/ui/select";
import { flatOptions, optionLabel } from "../_kit/fields";
import * as styles from "./styles";
import { typed, type ValueControl } from "./value";

// One value: an input of the editor's type, or a select of the field's options.
@Component({
    selector: "value-single",
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: "contents" },
    imports: [QUERY_BUILDER, Input, FIELD_PARTS, SELECT],
    template: `
        @let state = control().state();
        @if (state.editor === "select") {
            <ng-container kitSelect [items]="items()" [value]="text()"
                (valueChange)="$event !== null && control().set($event)">
                <button kitSelectTrigger queryBuilderValue aria-label="Value" [class]="styles.select">
                    <span kitSelectValue></span>
                </button>
                <kit-select-content>
                    @for (item of items(); track item.value) {
                        <div kitSelectItem [value]="item.value">{{ item.label }}</div>
                    }
                </kit-select-content>
            </ng-container>
        } @else {
            <div kitField [class]="styles.value">
                <div kitFieldRow>
                    <div kitFieldBody>
                        <input kitInput queryBuilderValue aria-label="Value" [type]="state.editor"
                            [value]="text()" (valueChange)="control().set(typed(state, $event))" />
                    </div>
                </div>
            </div>
        }
    `,
})
export class ValueSingle {
    readonly control = input.required<ValueControl>();
    protected readonly styles = styles;
    protected readonly typed = typed;
    protected readonly text = computed(() =>
        String(this.control().state().value ?? ""),
    );
    protected readonly items = computed(() =>
        flatOptions(this.control().state().options).map((option) => ({
            value: String(option.value),
            label: optionLabel(option),
        })),
    );
}
