import { ChangeDetectionStrategy, Component, computed } from "@angular/core";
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

/** What an input's text is as a value: a number for a number field (an empty input stays text). */
function typed(editor: string, text: string) {
    const number = Number(text);
    return editor === "number" && text.trim() !== "" && Number.isFinite(number)
        ? number
        : text;
}

// The value control the field's datatype calls for (`state().editor`).
@Component({
    selector: "value-editor",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER, Input, FIELD_PARTS, SELECT, SWITCH],
    template: `
        @let state = value.state();
        @switch (state.editor) {
            @case ("checkbox") {
                <button kitSwitch queryBuilderValue aria-label="Value" [checked]="state.value === true"
                    (checkedChange)="value.set($event)">
                    <span kitSwitchThumb></span>
                </button>
            }
            @case ("select") {
                <ng-container kitSelect [items]="items()" [value]="text()"
                    (valueChange)="$event !== null && value.set($event)">
                    <button kitSelectTrigger queryBuilderValue aria-label="Value" [class]="styles.select">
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
                            <input kitInput queryBuilderValue aria-label="Value" [type]="state.editor"
                                [value]="text()" (valueChange)="value.set(typed(state.editor, $event))" />
                        </div>
                    </div>
                </div>
            }
        }
    `,
})
export class ValueEditor {
    protected readonly styles = styles;
    protected readonly typed = typed;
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
}
