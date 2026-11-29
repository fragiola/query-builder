import { ChangeDetectionStrategy, Component } from "@angular/core";
import { QUERY_BUILDER } from "@fragiola/query-builder-angular";
import { SELECT } from "#/components/ui/select";
import { FIELDS, fieldLabel } from "../_kit/fields";
import * as styles from "./styles";

const ITEMS = FIELDS.map((field) => ({
    value: field.name,
    label: field.label,
}));

// A rule's field control, the kit's select wired by its directive: the same as in
// `nested-groups`, copied so that this folder is whole on its own.
@Component({
    selector: "field-select",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER, SELECT],
    template: `
        <ng-container kitSelect [items]="items" [value]="field.state().field"
            (valueChange)="$event && field.set($event)">
            <button kitSelectTrigger queryBuilderField #field="queryBuilderField" aria-label="Field"
                [class]="styles.select">
                <span kitSelectValue></span>
            </button>
            <kit-select-content>
                @for (name of field.state().fields; track name) {
                    <div kitSelectItem [value]="name">{{ label(name) }}</div>
                }
            </kit-select-content>
        </ng-container>
    `,
})
export class FieldSelect {
    protected readonly styles = styles;
    protected readonly items = ITEMS;
    protected label(name: string) {
        return fieldLabel(FIELDS, name);
    }
}
