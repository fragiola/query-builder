import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import {
    injectQueryBuilder,
    injectRule,
    QUERY_BUILDER,
} from "@fragiola/query-builder-angular";
import { LucideX } from "@lucide/angular";
import { Button } from "#/components/atoms/clickable";
import { FieldSelect } from "./field-select";
import { Flags } from "./flags";
import { LockToggle } from "./lock-toggle";
import { MuteToggle } from "./mute-toggle";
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
        FieldSelect,
        Flags,
        LockToggle,
        MuteToggle,
        OperatorSelect,
        ValueEditor,
    ],
    template: `
        @let state = rule.state();
        <div [queryBuilderRule]="nodeId()" [class]="styles.rule">
            <field-select />
            <operator-select />
            <value-editor />
            <node-flags [muted]="state.muted" [disabled]="state.disabled" />
            <span [class]="styles.spacer"></span>
            <lock-toggle [nodeId]="nodeId()" label="Lock rule" />
            <mute-toggle [nodeId]="nodeId()" label="Mute rule" />
            <button kitButton variant="icon" shape="square" size="sm" aria-label="Remove rule"
                [disabled]="state.disabled" (click)="remove()">
                <svg lucideX aria-hidden="true"></svg>
            </button>
        </div>
    `,
})
export class RuleRow {
    readonly nodeId = input.required<string>();
    protected readonly styles = styles;
    private readonly qb = injectQueryBuilder();
    protected readonly rule = injectRule(() => this.nodeId());

    protected remove() {
        this.qb.model().run("node.remove", { nodeId: this.nodeId() });
    }
}
