import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import {
    injectQueryBuilder,
    QUERY_BUILDER,
} from "@fragiola/query-builder-angular";
import { LucideBrackets, LucideX } from "@lucide/angular";
import { Button } from "#/components/atoms/clickable";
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
        LucideBrackets,
        LucideX,
        FieldSelect,
        OperatorSelect,
        ValueEditor,
    ],
    template: `
        <div [queryBuilderRule]="nodeId()" [class]="styles.rule">
            <field-select />
            <operator-select />
            <value-editor />
            <button kitButton variant="icon" shape="square" size="sm" aria-label="Wrap in a group"
                (click)="run('node.group')">
                <svg lucideBrackets aria-hidden="true"></svg>
            </button>
            <button kitButton variant="icon" shape="square" size="sm" aria-label="Remove rule"
                (click)="run('node.remove')">
                <svg lucideX aria-hidden="true"></svg>
            </button>
        </div>
    `,
})
export class RuleRow {
    readonly nodeId = input.required<string>();
    protected readonly styles = styles;
    private readonly qb = injectQueryBuilder();

    protected run(command: "node.group" | "node.remove") {
        this.qb.model().run(command, { nodeId: this.nodeId() });
    }
}
