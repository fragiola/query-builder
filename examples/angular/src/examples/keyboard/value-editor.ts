import { ChangeDetectionStrategy, Component, computed } from "@angular/core";
import {
    injectRuleValue,
    type JsonValue,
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

// One input per value: a between's two bounds side by side.
@Component({
    selector: "value-editor",
    changeDetection: ChangeDetectionStrategy.OnPush,
    // its inputs are the rule row's own flex items, as React's fragment
    host: { class: "contents" },
    imports: [QUERY_BUILDER, Input, FIELD_PARTS, SELECT, SWITCH],
    template: `
        @let state = value.state();
        @switch (state.editor) {
            @case ("none") {}
            @case ("checkbox") {
                <button kitSwitch queryBuilderValue aria-label="Value" [checked]="state.value === true"
                    [disabled]="state.disabled"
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
                <!-- a bound's place is its identity -->
                @for (each of values(); track $index) {
                    <div kitField [class]="styles.value">
                        <div kitFieldRow>
                            <div kitFieldBody>
                                <input kitInput queryBuilderValue
                                    [attr.aria-label]="values().length > 1 ? 'Value ' + ($index + 1) : 'Value'"
                                    [type]="state.editor === 'multiselect' ? 'text' : state.editor"
                                    [value]="textOf(each)" (valueChange)="edit($index, $event)" />
                            </div>
                        </div>
                    </div>
                }
            }
        }
    `,
})
export class ValueEditor {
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
    protected readonly values = computed((): readonly JsonValue[] => {
        const { value } = this.value.state();
        return Array.isArray(value) ? value : [value];
    });

    protected textOf(each: JsonValue) {
        return String(each ?? "");
    }

    /** The value with the input at `index` typed into it. */
    protected edit(index: number, text: string) {
        const { editor, value } = this.value.state();
        this.value.set(
            Array.isArray(value)
                ? value.map((each, at) =>
                      at === index ? typed(editor, text) : each,
                  )
                : typed(editor, text),
        );
    }
}
