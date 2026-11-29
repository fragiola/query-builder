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
import { Badge } from "#/components/atoms/badge";
import { Button } from "#/components/atoms/clickable";
import { COMBINATOR_LABELS } from "../_kit/fields";
import { AddGroup } from "./add-group";
import { EmptyState } from "./empty-state";
import { MAX_LEVELS } from "./levels";
import { RuleRow } from "./rule-row";
import * as styles from "./styles";

// A group: its header, then its children. Without `nodeId`, the root group.
@Component({
    selector: "group-block",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        QUERY_BUILDER,
        AddGroup,
        Badge,
        Button,
        LucidePlus,
        LucideX,
        RuleRow,
        EmptyState,
    ],
    template: `
        @let state = group.state();
        <div [queryBuilderGroup]="nodeId()" [attr.aria-label]="root() ? 'Query' : 'Group at level ' + state.level"
            [class]="styles.group">
            <div [class]="styles.header">
                <button queryBuilderCombinator #c="queryBuilderCombinator" [class]="styles.combinator">
                    {{ labels[c.state().combinator] }}
                </button>
                <span kitBadge variant="outline">Level {{ state.level }} of {{ maxLevels }}</span>
                <span [class]="styles.spacer"></span>
                <button kitButton variant="ghost" size="sm" (click)="addRule()">
                    <svg lucidePlus aria-hidden="true"></svg>
                    Rule
                </button>
                <!-- the level is part of the group's state: a move renders it again, and the check -->
                <add-group [groupId]="state.nodeId" [level]="state.level" />
                @if (!root()) {
                    <button kitButton variant="icon" shape="square" size="sm" aria-label="Remove group" (click)="remove()">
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
    protected readonly maxLevels = MAX_LEVELS;
    protected readonly group = injectGroup(() => this.nodeId());
    protected readonly root = computed(() => this.group.state().level === 1);
    private readonly qb = injectQueryBuilder();

    protected addRule() {
        this.qb.model().run("rule.add", { groupId: this.group.state().nodeId });
    }

    protected remove() {
        this.qb
            .model()
            .run("node.remove", { nodeId: this.group.state().nodeId });
    }
}
