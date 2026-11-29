import { ChangeDetectionStrategy, Component, computed } from "@angular/core";
import {
    type FieldOption,
    type FieldOptionGroup,
    injectRuleValue,
    QUERY_BUILDER,
} from "@fragiola/query-builder-angular";
import { Input } from "#/components/atoms/fields";
import { FIELD_PARTS } from "#/components/ui/field";
import { SELECT } from "#/components/ui/select";
import { SWITCH } from "#/components/ui/switch";
import { flatOptions, optionLabel } from "../_kit/fields";
import * as styles from "./styles";

const isGroup = (
    entry: FieldOption | FieldOptionGroup,
): entry is FieldOptionGroup => Array.isArray(entry.options);

// The value control `state().editor` calls for (a null check, "is empty", takes no value).
@Component({
    selector: "value-editor",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER, Input, FIELD_PARTS, SELECT, SWITCH],
    template: `
        @let state = value.state();
        @switch (state.editor) {
            @case ("none") {}
            @case ("checkbox") {
                <button kitSwitch queryBuilderValue aria-label="Value" [checked]="state.value === true"
                    (checkedChange)="value.set($event)">
                    <span kitSwitchThumb></span>
                </button>
            }
            @case ("select") {
                <ng-container kitSelect [items]="items()" [value]="text()"
                    (valueChange)="$event !== null && choose($event)">
                    <button kitSelectTrigger queryBuilderValue aria-label="Value" [class]="styles.select">
                        <span kitSelectValue></span>
                    </button>
                    <kit-select-content>
                        <!-- the config's groups keep their order -->
                        @for (entry of state.options; track $index) {
                            @if (isGroup(entry)) {
                                <div kitSelectGroup>
                                    <div kitSelectLabel>{{ entry.label }}</div>
                                    @for (option of entry.options; track option.value) {
                                        <div kitSelectItem [value]="valueOf(option)">{{ label(option) }}</div>
                                    }
                                </div>
                            } @else {
                                <div kitSelectItem [value]="valueOf(entry)">{{ label(entry) }}</div>
                            }
                        }
                    </kit-select-content>
                </ng-container>
            }
            @default {
                <div kitField [class]="styles.value">
                    <div kitFieldRow>
                        <div kitFieldBody>
                            <input kitInput queryBuilderValue aria-label="Value" [type]="state.editor"
                                [value]="text()" (valueChange)="type($event)" />
                        </div>
                    </div>
                </div>
            }
        }
    `,
})
export class ValueEditor {
    protected readonly styles = styles;
    protected readonly isGroup = isGroup;
    protected readonly label = optionLabel;
    protected readonly value = injectRuleValue();
    protected readonly text = computed(() =>
        String(this.value.state().value ?? ""),
    );
    private readonly options = computed(() =>
        flatOptions(this.value.state().options),
    );
    protected readonly items = computed(() =>
        this.options().map((option) => ({
            value: String(option.value),
            label: optionLabel(option),
        })),
    );

    protected valueOf(option: FieldOption) {
        return String(option.value);
    }

    /** A select gives text: the option's own value (a number or a boolean stays one). */
    protected choose(text: string) {
        this.value.set(
            this.options().find((option) => String(option.value) === text)
                ?.value ?? text,
        );
    }

    /** A number input gives text: the model holds a number. */
    protected type(text: string) {
        this.value.set(
            this.value.state().editor === "number" && text !== ""
                ? Number(text)
                : text,
        );
    }
}
