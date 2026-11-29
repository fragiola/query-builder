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
import {
    LucideFolderPlus,
    LucidePlus,
    LucideUngroup,
    LucideX,
} from "@lucide/angular";
import { Button } from "#/components/atoms/clickable";
import { COMBINATOR_LABELS } from "../_kit/fields";
import { EmptyState } from "./empty-state";
import { RuleRow } from "./rule-row";
import * as styles from "./styles";

// A group: its header, then its children with branch lines. Without `nodeId`, the root group.
// The component names itself in its template (`<group-block>`): the recursion.
@Component({
    selector: "group-block",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        QUERY_BUILDER,
        Button,
        LucideFolderPlus,
        LucidePlus,
        LucideUngroup,
        LucideX,
        RuleRow,
        EmptyState,
    ],
    template: `
        <div [queryBuilderGroup]="nodeId()" [attr.aria-label]="label()" [class]="styles.group">
            <div [class]="styles.header">
                <button queryBuilderNot [class]="styles.not">NOT</button>
                <button queryBuilderCombinator #c="queryBuilderCombinator" [class]="styles.combinator">
                    {{ labels[c.state().combinator] }}
                </button>
                <span [class]="styles.spacer"></span>
                <button kitButton variant="ghost" size="sm" (click)="run('rule.add')">
                    <svg lucidePlus aria-hidden="true"></svg>
                    Rule
                </button>
                <button kitButton variant="ghost" size="sm" (click)="run('group.add')">
                    <svg lucideFolderPlus aria-hidden="true"></svg>
                    Group
                </button>
                @if (!root()) {
                    <button kitButton variant="icon" shape="square" size="sm" aria-label="Ungroup"
                        (click)="run('group.ungroup')">
                        <svg lucideUngroup aria-hidden="true"></svg>
                    </button>
                    <button kitButton variant="icon" shape="square" size="sm" aria-label="Remove group"
                        (click)="remove()">
                        <svg lucideX aria-hidden="true"></svg>
                    </button>
                }
            </div>
            <div queryBuilderRules [class]="styles.rules">
                <!-- one view per child, created once: an edit renders no other child -->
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
    private readonly group = injectGroup(() => this.nodeId());
    protected readonly root = computed(() => this.group.state().level === 1);
    protected readonly label = computed(() =>
        this.root() ? "Query" : `Group at level ${this.group.state().level}`,
    );

    protected run(command: "rule.add" | "group.add" | "group.ungroup") {
        this.qb.model().run(command, { groupId: this.group.state().nodeId });
    }

    protected remove() {
        this.qb.model().run("node.remove", {
            nodeId: this.group.state().nodeId,
        });
    }
}
