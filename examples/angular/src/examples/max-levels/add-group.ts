import {
    ChangeDetectionStrategy,
    Component,
    computed,
    input,
} from "@angular/core";
import { injectQueryBuilder } from "@fragiola/query-builder-angular";
import { LucideFolderPlus } from "@lucide/angular";
import { Button } from "#/components/atoms/clickable";
import { MAX_LEVELS } from "./levels";
import * as styles from "./styles";

let buttons = 0;

// The group's "Group" button, offered only when the model would take it: `model.check` is a dry
// run of `group.add`, with the refusal when it would not. Read again when the group's level
// changes (the model is no reactive state: the inputs are what the computed follows).
@Component({
    selector: "add-group",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Button, LucideFolderPlus],
    host: { class: "contents" },
    template: `
        <button kitButton variant="ghost" size="sm" [disabled]="reason() !== undefined"
            [attr.aria-describedby]="reason() ? reasonId : null" (click)="add()">
            <svg lucideFolderPlus aria-hidden="true"></svg>
            Group
        </button>
        @if (reason(); as reason) {
            <span [id]="reasonId" [class]="styles.reason">{{ reason }}</span>
        }
    `,
})
export class AddGroup {
    readonly groupId = input.required<string>();
    readonly level = input.required<number>();
    protected readonly styles = styles;
    protected readonly reasonId = `add-group-${++buttons}`;
    private readonly qb = injectQueryBuilder();
    protected readonly reason = computed(() => {
        const check = this.qb
            .model()
            .check("group.add", { groupId: this.groupId() });
        if (check.ok) return undefined;
        return this.level() >= MAX_LEVELS
            ? `Groups go at most ${MAX_LEVELS} levels deep.`
            : check.error.message;
    });

    protected add() {
        this.qb.model().run("group.add", { groupId: this.groupId() });
    }
}
