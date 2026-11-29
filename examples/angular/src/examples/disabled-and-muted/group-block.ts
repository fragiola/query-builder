import {
    ChangeDetectionStrategy,
    Component,
    computed,
    input,
} from "@angular/core";
import {
    injectGroup,
    injectQueryBuilder,
    QUERY_BUILDER,
} from "@fragiola/query-builder-angular";
import { LucidePlus, LucideX } from "@lucide/angular";
import { Button } from "#/components/atoms/clickable";
import { COMBINATOR_LABELS } from "../_kit/fields";
import { EmptyState } from "./empty-state";
import { Flags } from "./flags";
import { LockToggle } from "./lock-toggle";
import { MuteToggle } from "./mute-toggle";
import { RuleRow } from "./rule-row";
import * as styles from "./styles";

// A group: its header with its lock and mute, then its children. Without `nodeId`, the root. A
// child group is this component again.
@Component({
    selector: "group-block",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        QUERY_BUILDER,
        Button,
        LucidePlus,
        LucideX,
        Flags,
        LockToggle,
        MuteToggle,
        RuleRow,
        EmptyState,
    ],
    template: `
        @let state = group.state();
        <div [queryBuilderGroup]="nodeId()" [attr.aria-label]="name()" [class]="styles.group">
            <div [class]="styles.header">
                <button queryBuilderCombinator #c="queryBuilderCombinator" [class]="styles.combinator">{{ labels[c.state().combinator] }}</button>
                <node-flags [muted]="state.muted" [disabled]="state.disabled" />
                <span [class]="styles.spacer"></span>
                <button kitButton variant="ghost" size="sm" [disabled]="state.disabled" (click)="add()">
                    <svg lucidePlus aria-hidden="true"></svg>
                    Rule
                </button>
                <lock-toggle [nodeId]="state.nodeId" [label]="root() ? 'Lock query' : 'Lock group'" />
                @if (!root()) {
                    <mute-toggle [nodeId]="state.nodeId" label="Mute group" />
                    <button kitButton variant="icon" shape="square" size="sm" aria-label="Remove group"
                        [disabled]="state.disabled" (click)="remove()">
                        <svg lucideX aria-hidden="true"></svg>
                    </button>
                }
            </div>
            <div queryBuilderRules [class]="styles.rules">
                <div *queryBuilderChild="let child" [queryBuilderItem]="child" [class]="styles.item">
                    @if (child.type === "group") {
                        <group-block [nodeId]="child.id" />
                    } @else {
                        <rule-row [nodeId]="child.id" />
                    }
                </div>
            </div>
            <div *queryBuilderEmpty [class]="root() ? styles.emptyState : styles.emptyNested">
                <empty-state />
            </div>
        </div>
    `,
})
export class GroupBlock {
    readonly nodeId = input<string>();
    protected readonly styles = styles;
    protected readonly labels = COMBINATOR_LABELS;
    private readonly qb = injectQueryBuilder();
    protected readonly group = injectGroup(() => this.nodeId());
    protected readonly root = computed(() => this.group.state().level === 1);
    protected readonly name = computed(() =>
        this.root() ? "Query" : `Group at level ${this.group.state().level}`,
    );

    protected add() {
        this.qb.model().run("rule.add", { groupId: this.group.state().nodeId });
    }

    protected remove() {
        this.qb
            .model()
            .run("node.remove", { nodeId: this.group.state().nodeId });
    }
}
