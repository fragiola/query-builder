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
    LucideBrackets,
    LucideFolderPlus,
    LucidePlus,
    LucideX,
} from "@lucide/angular";
import { Button } from "#/components/atoms/clickable";
import { COMBINATOR_LABELS } from "../_kit/fields";
import { EmptyState } from "./empty-state";
import { HELP_ID } from "./help";
import { RuleRow } from "./rule-row";
import * as styles from "./styles";

// A group: its handle and header, then its children. Without `nodeId`, the root group.
@Component({
    selector: "group-block",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        QUERY_BUILDER,
        Button,
        LucideBrackets,
        LucideFolderPlus,
        LucidePlus,
        LucideX,
        RuleRow,
        EmptyState,
    ],
    template: `
        <div [queryBuilderGroup]="nodeId()" [attr.aria-label]="root() ? 'Query' : 'Group at level ' + group.state().level"
            [class]="styles.group">
            <div [class]="styles.header">
                <button queryBuilderHandle [attr.aria-label]="root() ? 'Query' : 'Group'" [attr.aria-describedby]="help"
                    [class]="styles.handle">
                    <svg lucideBrackets aria-hidden="true"></svg>
                </button>
                <button queryBuilderCombinator #c="queryBuilderCombinator" [class]="styles.combinator">
                    {{ labels[c.state().combinator] }}
                </button>
                <span [class]="styles.spacer"></span>
                <button kitButton variant="ghost" size="sm" (click)="add('rule.add')">
                    <svg lucidePlus aria-hidden="true"></svg>
                    Rule
                </button>
                <button kitButton variant="ghost" size="sm" (click)="add('group.add')">
                    <svg lucideFolderPlus aria-hidden="true"></svg>
                    Group
                </button>
                @if (!root()) {
                    <button kitButton variant="icon" shape="square" size="sm" aria-label="Remove group"
                        (click)="remove()">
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
    protected readonly help = HELP_ID;
    private readonly qb = injectQueryBuilder();
    protected readonly group = injectGroup(() => this.nodeId());
    protected readonly root = computed(() => this.group.state().level === 1);

    protected add(command: "rule.add" | "group.add") {
        this.qb.model().run(command, { groupId: this.group.state().nodeId });
    }

    protected remove() {
        this.qb.model().run("node.remove", {
            nodeId: this.group.state().nodeId,
        });
    }
}
