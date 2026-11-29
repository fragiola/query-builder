import { ChangeDetectionStrategy, Component, computed } from "@angular/core";
import {
    injectGroup,
    injectQueryBuilder,
} from "@fragiola/query-builder-angular";
import { LucideFolderPlus, LucidePlus } from "@lucide/angular";
import { Button } from "#/components/atoms/clickable";
import { focusAdded } from "../_kit/focus";
import * as styles from "./styles";

// A group's empty state, inside `*queryBuilderEmpty` (shown only while the group has no
// children): a message and the add actions. Its buttons go away with it, so the focus moves into
// what they add (`focusAdded`: the new node's handle, else its first control).
@Component({
    selector: "empty-state",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Button, LucideFolderPlus, LucidePlus],
    host: { class: "contents" },
    template: `
        <p [class]="styles.emptyText">
            {{ root() ? "No rules yet: add a rule or a group to start the query." : "No rules in this group yet." }}
        </p>
        <div [class]="styles.emptyActions">
            <button kitButton variant="ghost" size="sm" (click)="add('rule.add', $event)">
                <svg lucidePlus aria-hidden="true"></svg>
                Add rule
            </button>
            @if (root()) {
                <button kitButton variant="ghost" size="sm" (click)="add('group.add', $event)">
                    <svg lucideFolderPlus aria-hidden="true"></svg>
                    Add group
                </button>
            }
        </div>
    `,
})
export class EmptyState {
    protected readonly styles = styles;
    private readonly qb = injectQueryBuilder();
    // the enclosing group: the `[queryBuilderGroup]` the empty state is in
    private readonly group = injectGroup();
    protected readonly root = computed(() => this.group.state().level === 1);

    protected add(command: "rule.add" | "group.add", event: Event) {
        const from = event.currentTarget as HTMLElement;
        const result = this.qb
            .model()
            .run(command, { groupId: this.group.state().nodeId });
        if (result.ok) focusAdded(from, result.value.id);
    }
}
