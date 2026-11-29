import {
    ChangeDetectionStrategy,
    Component,
    computed,
    input,
} from "@angular/core";
import {
    injectRuleValue,
    QUERY_BUILDER,
} from "@fragiola/query-builder-angular";
import { Input } from "#/components/atoms/fields";
import { FIELD_PARTS } from "#/components/ui/field";
import { SELECT } from "#/components/ui/select";
import { SWITCH } from "#/components/ui/switch";
import { flatOptions, optionLabel } from "../_kit/fields";
import * as styles from "./styles";

// The value control `state().editor` calls for; `aria-invalid` comes with the control directive.
@Component({
    selector: "value-editor",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER, Input, FIELD_PARTS, SELECT, SWITCH],
    template: `
        @let state = value.state();
        @switch (state.editor) {
            @case ("none") {}
            @case ("checkbox") {
                <button kitSwitch queryBuilderValue aria-label="Value" [attr.aria-describedby]="describedBy()"
                    [checked]="state.value === true" (checkedChange)="value.set($event)">
                    <span kitSwitchThumb></span>
                </button>
            }
            @case ("select") {
                <ng-container kitSelect [items]="items()" [value]="text()"
                    (valueChange)="$event !== null && value.set($event)">
                    <button kitSelectTrigger queryBuilderValue aria-label="Value"
                        [attr.aria-describedby]="describedBy()" [class]="styles.select">
                        <span kitSelectValue></span>
                    </button>
                    <kit-select-content>
                        @for (item of items(); track item.value) {
                            <div kitSelectItem [value]="item.value">{{ item.label }}</div>
                        }
                    </kit-select-content>
                </ng-container>
            }
            @default {
                <div kitField [class]="styles.value">
                    <div kitFieldRow>
                        <div kitFieldBody>
                            <input kitInput queryBuilderValue aria-label="Value"
                                [attr.aria-describedby]="describedBy()" [type]="state.editor"
                                [value]="text()" (valueChange)="input($event)" />
                        </div>
                    </div>
                </div>
            }
        }
    `,
})
export class ValueEditor {
    readonly describedBy = input.required<string>();
    protected readonly styles = styles;
    protected readonly value = injectRuleValue();
    protected readonly text = computed(() =>
        String(this.value.state().value ?? ""),
    );
    protected readonly items = computed(() =>
        flatOptions(this.value.state().options).map((option) => ({
            value: String(option.value),
            label: optionLabel(option),
        })),
    );

    protected input(text: string) {
        // a number input gives text: the model holds a number (an emptied one stays "", which
        // the validator reports)
        this.value.set(
            this.value.state().editor === "number" && text !== ""
                ? Number(text)
                : text,
        );
    }
}
