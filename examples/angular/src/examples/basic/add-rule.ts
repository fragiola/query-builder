import { ChangeDetectionStrategy, Component } from "@angular/core";
import { injectQueryBuilder } from "@fragiola/query-builder-angular";
import { LucidePlus } from "@lucide/angular";
import { Button } from "#/components/atoms/clickable";

@Component({
    selector: "add-rule",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Button, LucidePlus],
    template: `
        <button kitButton variant="ghost" size="sm" (click)="add()">
            <svg lucidePlus aria-hidden="true"></svg>
            Add rule
        </button>
    `,
})
export class AddRule {
    private readonly qb = injectQueryBuilder();

    protected add() {
        const model = this.qb.model();
        model.run("rule.add", { groupId: model.get("query").id });
    }
}
