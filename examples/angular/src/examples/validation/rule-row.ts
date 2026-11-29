import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import {
    injectQueryBuilder,
    QUERY_BUILDER,
} from "@fragiola/query-builder-angular";
import { LucideX } from "@lucide/angular";
import { Button } from "#/components/atoms/clickable";
import { FieldSelect } from "./field-select";
import { OperatorSelect } from "./operator-select";
import { RuleReasons } from "./rule-reasons";
import * as styles from "./styles";
import { ValueEditor } from "./value-editor";

let rows = 0;

@Component({
    selector: "rule-row",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        QUERY_BUILDER,
        Button,
        LucideX,
        FieldSelect,
        OperatorSelect,
        RuleReasons,
        ValueEditor,
    ],
    template: `
        <div [queryBuilderRule]="nodeId()" [class]="styles.rule">
            <field-select />
            <operator-select />
            <value-editor [describedBy]="reasonsId" />
            <button kitButton variant="icon" shape="square" size="sm" aria-label="Remove rule" (click)="remove()">
                <svg lucideX aria-hidden="true"></svg>
            </button>
            <rule-reasons [id]="reasonsId" />
        </div>
    `,
})
export class RuleRow {
    readonly nodeId = input.required<string>();
    protected readonly styles = styles;
    // the reasons describe the value control
    protected readonly reasonsId = `rule-reasons-${++rows}`;
    private readonly qb = injectQueryBuilder();

    protected remove() {
        this.qb.model().run("node.remove", { nodeId: this.nodeId() });
    }
}
