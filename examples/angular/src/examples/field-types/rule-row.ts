import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import {
    injectQueryBuilder,
    QUERY_BUILDER,
} from "@fragiola/query-builder-angular";
import { LucideX } from "@lucide/angular";
import { Button } from "#/components/atoms/clickable";
import { DatatypeBadge } from "./datatype-badge";
import { FieldSelect } from "./field-select";
import { OperatorSelect } from "./operator-select";
import * as styles from "./styles";
import { ValueEditor } from "./value-editor";

@Component({
    selector: "rule-row",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        QUERY_BUILDER,
        Button,
        LucideX,
        DatatypeBadge,
        FieldSelect,
        OperatorSelect,
        ValueEditor,
    ],
    template: `
        <div [queryBuilderRule]="nodeId()" [class]="styles.rule">
            <field-select />
            <datatype-badge />
            <operator-select />
            <value-editor />
            <button kitButton variant="icon" shape="square" size="sm" aria-label="Remove rule" (click)="remove()">
                <svg lucideX aria-hidden="true"></svg>
            </button>
        </div>
    `,
})
export class RuleRow {
    readonly nodeId = input.required<string>();
    protected readonly styles = styles;
    private readonly qb = injectQueryBuilder();

    protected remove() {
        this.qb.model().run("node.remove", { nodeId: this.nodeId() });
    }
}
