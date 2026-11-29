import {
    ChangeDetectionStrategy,
    Component,
    computed,
    input,
} from "@angular/core";
import { type JsonValue, QUERY_BUILDER } from "@fragiola/query-builder-angular";
import { Input } from "#/components/atoms/fields";
import { FIELD_PARTS } from "#/components/ui/field";
import * as styles from "./styles";
import { listOf, typed, type ValueControl } from "./value";

// `between`: two inputs, the value `[from, to]`.
@Component({
    selector: "value-bounds",
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: "contents" },
    imports: [QUERY_BUILDER, Input, FIELD_PARTS],
    template: `
        @let state = control().state();
        <div kitField [class]="styles.bound">
            <div kitFieldRow>
                <div kitFieldBody>
                    <input kitInput queryBuilderValue aria-label="From" [type]="state.editor"
                        [value]="text(bounds()[0])" (valueChange)="edit(0, $event)" />
                </div>
            </div>
        </div>
        <span aria-hidden="true" [class]="styles.and">and</span>
        <div kitField [class]="styles.bound">
            <div kitFieldRow>
                <div kitFieldBody>
                    <input kitInput queryBuilderValue aria-label="To" [type]="state.editor"
                        [value]="text(bounds()[1])" (valueChange)="edit(1, $event)" />
                </div>
            </div>
        </div>
    `,
})
export class ValueBounds {
    readonly control = input.required<ValueControl>();
    protected readonly styles = styles;
    protected readonly bounds = computed(() => {
        const [from, to] = listOf(this.control().state().value);
        return [from, to] as const;
    });

    protected text(value: JsonValue | undefined) {
        return String(value ?? "");
    }

    protected edit(at: 0 | 1, text: string) {
        const [from, to] = this.bounds();
        const next: JsonValue[] = [from ?? "", to ?? ""];
        next[at] = typed(this.control().state(), text);
        this.control().set(next);
    }
}
