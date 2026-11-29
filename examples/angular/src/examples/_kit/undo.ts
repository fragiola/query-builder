// Undo/redo for a query builder, as app code: the package ships none, so what counts as a step is
// the app's (here: every commit, with the keystrokes of one value merged into one step). Copy this
// file and change it freely.
import type {
    CommandEvent,
    Group,
    QueryBuilderModel,
    QueryDocument,
} from "@fragiola/query-builder-angular";

/** What an {@link UndoHistory} shows: the same object until something changes. */
export interface UndoSnapshot {
    /** the model to render: undo and redo load a new one */
    readonly model: QueryBuilderModel;
    readonly canUndo: boolean;
    readonly canRedo: boolean;
    /** the commands undo goes back through, the next one last */
    readonly undoSteps: readonly string[];
}

interface Step {
    readonly command: string;
    /** the rule a value edit typed into: the next keystroke in it joins this step */
    readonly ruleId?: string;
    readonly query: Group;
}

/**
 * The history of a query: each commit keeps the query before it. The model has no command that
 * replaces the whole query, so undo and redo load the kept document into a new model (`create`),
 * which the app renders (`snapshot.model`); its nodes keep their ids.
 *
 * ```ts
 * const history = new UndoHistory(createQueryBuilderModel(json, options), (doc) =>
 *     createQueryBuilderModel(doc, options),
 * );
 * ```
 */
export class UndoHistory {
    private model: QueryBuilderModel;
    private readonly create: (document: QueryDocument) => QueryBuilderModel;
    private undoBuffer: Step[] = [];
    private redoBuffer: Step[] = [];
    private stop: () => void;
    private readonly listeners = new Set<() => void>();
    private snapshot: UndoSnapshot;

    constructor(
        model: QueryBuilderModel,
        create: (document: QueryDocument) => QueryBuilderModel,
    ) {
        this.model = model;
        this.create = create;
        this.stop = model.subscribe(this.onCommit);
        this.snapshot = this.createSnapshot();
    }

    undo() {
        this.swap(this.undoBuffer, this.redoBuffer);
    }

    redo() {
        this.swap(this.redoBuffer, this.undoBuffer);
    }

    /** The current state, the same object until it changes (bound, for `useSyncExternalStore`). */
    getSnapshot = (): UndoSnapshot => this.snapshot;

    /** Calls `listener` whenever the snapshot changes; returns its remover (bound). */
    subscribe = (listener: () => void): (() => void) => {
        this.listeners.add(listener);
        return () => {
            this.listeners.delete(listener);
        };
    };

    private readonly onCommit = (event: CommandEvent) => {
        // a step of a continuous gesture is not a step of the history
        if (event.transient) return;
        const ruleId =
            event.command === "rule.set-value"
                ? (event.payload as { ruleId: string }).ruleId
                : undefined;
        const last = this.undoBuffer.at(-1);
        // typing in one value is one step: the step before the first keystroke stays
        if (
            !(ruleId && last?.ruleId === ruleId && this.redoBuffer.length === 0)
        ) {
            this.undoBuffer.push({
                command: event.command,
                ruleId,
                query: event.before,
            });
        }
        this.redoBuffer = [];
        this.changed();
    };

    private swap(from: Step[], to: Step[]) {
        const step = from.pop();
        if (!step) return;
        to.push({ command: step.command, query: this.model.get("query") });
        this.stop();
        this.model = this.create({ version: 1, query: step.query });
        this.stop = this.model.subscribe(this.onCommit);
        this.changed();
    }

    private changed() {
        this.snapshot = this.createSnapshot();
        for (const listener of [...this.listeners]) listener();
    }

    private createSnapshot(): UndoSnapshot {
        return {
            model: this.model,
            canUndo: this.undoBuffer.length > 0,
            canRedo: this.redoBuffer.length > 0,
            undoSteps: this.undoBuffer.map((step) => step.command),
        };
    }
}
