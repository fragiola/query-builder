import { ChangeDetectionStrategy, Component } from "@angular/core";
import { injectQueryBuilder } from "@fragiola/query-builder-angular";
import { LucidePlus } from "@lucide/angular";
import { Button } from "#/components/atoms/clickable";
import { focusAdded } from "../_kit/focus";
import * as styles from "./styles";

// The query's empty state, inside `*queryBuilderEmpty` (shown only while the root has no rules): a
// message and the add action. Its button goes away with it, so the focus moves into the new rule
// (`focusAdded`: its first control).
@Component({
    selector: "empty-state",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Button, LucidePlus],
    host: { class: "contents" },
    template: `
        <p [class]="styles.emptyText">No rules yet: add a rule to start the query.</p>
        <div [class]="styles.emptyActions">
            <button kitButton variant="ghost" size="sm" (click)="add($event)">
                <svg lucidePlus aria-hidden="true"></svg>
                Add rule
            </button>
        </div>
    `,
})
export class EmptyState {
    protected readonly styles = styles;
    private readonly qb = injectQueryBuilder();

    protected add(event: Event) {
        const from = event.currentTarget as HTMLElement;
        const model = this.qb.model();
        const result = model.run("rule.add", {
            groupId: model.get("query").id,
        });
        if (result.ok) focusAdded(from, result.value.id);
    }
}
