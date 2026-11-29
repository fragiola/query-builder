import {
    ChangeDetectionStrategy,
    Component,
    computed,
    effect,
    input,
    output,
    signal,
    untracked,
} from "@angular/core";
import { LucideRedo2, LucideUndo2 } from "@lucide/angular";
import { Button } from "#/components/atoms/clickable";
import type { UndoHistory, UndoSnapshot } from "../_kit/undo";
import * as styles from "./styles";

/** What each command is called in the steps list: the names are the package's, the words the app's. */
const STEP_LABELS: Readonly<Record<string, string>> = {
    "rule.add": "Add a rule",
    "group.add": "Add a group",
    "node.remove": "Remove",
    "rule.set-field": "Change a field",
    "rule.set-operator": "Change an operator",
    "rule.set-value": "Edit a value",
    "group.set-combinator": "Switch AND / OR",
    "group.set-not": "Toggle NOT",
};

// The Undo and Redo buttons and the steps undo goes back through, latest first.
@Component({
    selector: "history-bar",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Button, LucideRedo2, LucideUndo2],
    template: `
        @let state = snapshot();
        <div [class]="styles.bar">
            <div [class]="styles.buttons">
                <button kitButton variant="outline" size="sm" [disabled]="!state?.canUndo"
                    aria-keyshortcuts="Control+Z Meta+Z" (click)="step.emit('undo')">
                    <svg lucideUndo2 aria-hidden="true"></svg>
                    Undo
                </button>
                <button kitButton variant="outline" size="sm" [disabled]="!state?.canRedo"
                    aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z Control+Y" (click)="step.emit('redo')">
                    <svg lucideRedo2 aria-hidden="true"></svg>
                    Redo
                </button>
            </div>
            <ol aria-label="Undo steps" data-testid="steps" [class]="styles.steps">
                <!-- a step's place is its identity -->
                @for (command of steps(); track $index) {
                    <li [class]="styles.step">{{ labels[command] ?? command }}</li>
                } @empty {
                    <li [class]="styles.empty">No changes yet</li>
                }
            </ol>
        </div>
    `,
})
export class HistoryBar {
    readonly history = input.required<UndoHistory>();
    readonly step = output<"undo" | "redo">();
    protected readonly styles = styles;
    protected readonly labels = STEP_LABELS;
    protected readonly snapshot = signal<UndoSnapshot | undefined>(undefined);
    protected readonly steps = computed(() =>
        [...(this.snapshot()?.undoSteps ?? [])].reverse(),
    );

    constructor() {
        effect((onCleanup) => {
            const history = this.history();
            untracked(() => {
                this.snapshot.set(history.getSnapshot());
                onCleanup(
                    history.subscribe(() =>
                        this.snapshot.set(history.getSnapshot()),
                    ),
                );
            });
        });
    }
}
