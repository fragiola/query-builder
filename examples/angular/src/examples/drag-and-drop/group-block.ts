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
import { DropIndicator } from "@fragiola/query-builder-angular/drag-and-drop";
import {
    LucideFolderPlus,
    LucideGripVertical,
    LucidePlus,
    LucideX,
} from "@lucide/angular";
import { Button } from "#/components/atoms/clickable";
import { COMBINATOR_LABELS } from "../_kit/fields";
import { EmptyState } from "./empty-state";
import { HELP_ID } from "./help";
import { RuleRow } from "./rule-row";
import * as styles from "./styles";

// A group: its handle and header, its children, its drop indicator. Without `nodeId`, the root. A
// child group is this component again.
@Component({
    selector: "group-block",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        QUERY_BUILDER,
        DropIndicator,
        Button,
        LucideFolderPlus,
        LucideGripVertical,
        LucidePlus,
        LucideX,
        RuleRow,
        EmptyState,
    ],
    template: `
        <div [queryBuilderGroup]="nodeId()" [attr.aria-label]="name()" [class]="styles.group">
            <div [class]="styles.header">
                <!-- the root stays where it is: its handle is the structure's tab stop only -->
                <button queryBuilderHandle [attr.aria-label]="root() ? 'Query' : 'Move group'"
                    [attr.aria-describedby]="help" [class]="styles.handle">
                    <svg lucideGripVertical aria-hidden="true"></svg>
                </button>
                <button queryBuilderCombinator #c="queryBuilderCombinator" [class]="styles.combinator">{{ labels[c.state().combinator] }}</button>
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
                    <button kitButton variant="icon" shape="square" size="sm" aria-label="Remove group" (click)="remove()">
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
            <div *queryBuilderDropIndicator [class]="styles.dropIndicator"></div>
        </div>
    `,
})
export class GroupBlock {
    readonly nodeId = input<string>();
    protected readonly styles = styles;
    protected readonly labels = COMBINATOR_LABELS;
    protected readonly help = HELP_ID;
    private readonly qb = injectQueryBuilder();
    private readonly group = injectGroup(() => this.nodeId());
    protected readonly root = computed(() => this.group.state().level === 1);
    protected readonly name = computed(() =>
        this.root() ? "Query" : `Group at level ${this.group.state().level}`,
    );

    protected add(command: "rule.add" | "group.add") {
        this.qb.model().run(command, { groupId: this.group.state().nodeId });
    }

    protected remove() {
        this.qb
            .model()
            .run("node.remove", { nodeId: this.group.state().nodeId });
    }
}
