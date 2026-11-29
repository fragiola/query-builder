import {
    ChangeDetectionStrategy,
    Component,
    computed,
    input,
    signal,
} from "@angular/core";
import { type JsonValue, QUERY_BUILDER } from "@fragiola/query-builder-angular";
import { LucidePlus, LucideX } from "@lucide/angular";
import { Button } from "#/components/atoms/clickable";
import { Input } from "#/components/atoms/fields";
import { FIELD_PARTS } from "#/components/ui/field";
import * as styles from "./styles";
import { listOf, typed, type ValueControl } from "./value";

// `in` on a text or number field: the values as chips, and an input that adds one.
@Component({
    selector: "value-words",
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: "contents" },
    imports: [QUERY_BUILDER, Button, Input, FIELD_PARTS, LucidePlus, LucideX],
    template: `
        @let state = control().state();
        <fieldset queryBuilderValue aria-label="Values" [class]="styles.words">
            <ul aria-label="Chosen values" [class]="styles.chips">
                <!-- a list may repeat a value: its place is its key -->
                @for (word of words(); track $index) {
                    <li [class]="styles.chip">{{ text(word) }}<button kitButton variant="icon" shape="square"
                            size="sm" [disabled]="state.disabled" [attr.aria-label]="'Remove ' + text(word)"
                            (click)="remove($index)">
                            <svg lucideX aria-hidden="true"></svg>
                        </button></li>
                }
            </ul>
            <div kitField [class]="styles.draft">
                <div kitFieldRow>
                    <div kitFieldBody>
                        <input kitInput aria-label="New value" [type]="state.editor === 'number' ? 'number' : 'text'"
                            [disabled]="state.disabled" [(value)]="draft" (keydown.enter)="enter($event)" />
                    </div>
                </div>
            </div>
            <button kitButton variant="icon" shape="square" size="sm" [disabled]="state.disabled"
                aria-label="Add value" (click)="add()">
                <svg lucidePlus aria-hidden="true"></svg>
            </button>
        </fieldset>
    `,
})
export class ValueWords {
    readonly control = input.required<ValueControl>();
    protected readonly styles = styles;
    protected readonly draft = signal("");
    protected readonly words = computed(() =>
        listOf(this.control().state().value),
    );

    protected text(word: JsonValue) {
        return String(word);
    }

    protected remove(index: number) {
        this.control().set(this.words().filter((_, at) => at !== index));
    }

    protected add() {
        const text = this.draft().trim();
        if (text === "") return;
        this.control().set([
            ...this.words(),
            typed(this.control().state(), text),
        ]);
        this.draft.set("");
    }

    protected enter(event: Event) {
        event.preventDefault();
        this.add();
    }
}
