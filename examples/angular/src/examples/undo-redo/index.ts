import {
    afterNextRender,
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    type ElementRef,
    Injector,
    inject,
    signal,
    viewChild,
} from "@angular/core";
import {
    createQueryBuilderModel,
    QUERY_BUILDER,
    type QueryDocumentJson,
} from "@fragiola/query-builder-angular";
import { FIELDS } from "../_kit/fields";
import { SIMPLE } from "../_kit/queries";
import { UndoHistory } from "../_kit/undo";
import { GroupBlock } from "./group-block";
import { HistoryBar } from "./history-bar";
import * as styles from "./styles";

const create = (document: QueryDocumentJson) =>
    createQueryBuilderModel(document, { fields: FIELDS });

// Undo and redo as app code over the command bus (`_kit/undo.ts`): every commit is a step, the
// keystrokes typed in one value one step. The model has no command that replaces its query, so an
// undo loads the kept document into a new model; the app renders the history's current model, and
// the root takes the new one in place (its nodes keep their ids, so every control keeps its
// element and the focus stays where it was).
@Component({
    selector: "example-undo-redo",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER, GroupBlock, HistoryBar],
    template: `
        <div #root [queryBuilderRoot]="model()" tabindex="-1" [class]="styles.root" (keydown)="onKeyDown($event)">
            <history-bar [history]="history" (step)="step($event)" />
            <group-block />
        </div>
    `,
})
export default class UndoRedo {
    protected readonly styles = styles;
    protected readonly history = new UndoHistory(create(SIMPLE), (document) =>
        create(document),
    );
    // only the model: the buttons and the steps read the rest themselves, so typing renders them
    // and the edited control, not the whole query builder
    protected readonly model = signal(this.history.getSnapshot().model);
    private readonly root = viewChild.required<ElementRef<HTMLElement>>("root");
    private readonly injector = inject(Injector);

    constructor() {
        inject(DestroyRef).onDestroy(
            this.history.subscribe(() =>
                this.model.set(this.history.getSnapshot().model),
            ),
        );
    }

    protected step(direction: "undo" | "redo") {
        if (direction === "undo") this.history.undo();
        else this.history.redo();
        // the control that had the focus is gone (an undone rule), or a button just disabled:
        // keep the keyboard in the example
        afterNextRender(
            () => {
                const root = this.root().nativeElement;
                const active = root.ownerDocument.activeElement;
                if (
                    !active ||
                    active === root.ownerDocument.body ||
                    active.matches(":disabled")
                ) {
                    root.focus();
                }
            },
            { injector: this.injector },
        );
    }

    protected onKeyDown(event: KeyboardEvent) {
        if (event.isComposing || event.altKey) return;
        if (!(event.ctrlKey || event.metaKey)) return;
        const key = event.key.toLowerCase();
        const redo = (key === "z" && event.shiftKey) || key === "y";
        if (key !== "z" && !redo) return;
        // the browser's own undo of an input would edit around the model: the history decides
        event.preventDefault();
        this.step(redo ? "redo" : "undo");
    }
}
