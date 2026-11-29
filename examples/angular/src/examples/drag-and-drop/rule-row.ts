import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import {
    injectQueryBuilder,
    QUERY_BUILDER,
} from "@fragiola/query-builder-angular";
import { DropIndicator } from "@fragiola/query-builder-angular/drag-and-drop";
import { LucideX } from "@lucide/angular";
import { Button } from "#/components/atoms/clickable";
import { FieldSelect } from "./field-select";
import { OperatorSelect } from "./operator-select";
import { RuleHandle } from "./rule-handle";
import * as styles from "./styles";
import { ValueEditor } from "./value-editor";

@Component({
    selector: "rule-row",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        QUERY_BUILDER,
        DropIndicator,
        Button,
        LucideX,
        FieldSelect,
        OperatorSelect,
        RuleHandle,
        ValueEditor,
    ],
    template: `
        <div [queryBuilderRule]="nodeId()" [class]="styles.rule">
            <rule-handle />
            <field-select />
            <operator-select />
            <value-editor />
            <button kitButton variant="icon" shape="square" size="sm" aria-label="Remove rule" (click)="remove()">
                <svg lucideX aria-hidden="true"></svg>
            </button>
            <div *queryBuilderDropIndicator [class]="styles.dropIndicator"></div>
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
