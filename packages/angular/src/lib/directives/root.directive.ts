import {
    ApplicationRef,
    computed,
    Directive,
    ErrorHandler,
    effect,
    inject,
    input,
    output,
    PLATFORM_ID,
    type Signal,
    untracked,
} from "@angular/core";
import {
    type Announcement,
    type AnyFeature,
    createQueryBuilderEngine,
    type QueryBuilderEngine,
    type QueryBuilderModel,
    type QueryBuilderTypes,
} from "@fragiola/query-builder";
import {
    beforeInputs,
    bindAttributes,
    createNodeStore,
    injectHost,
    nodeSnapshot,
    QUERY_BUILDER_CONTEXT,
    type QueryBuilderContext,
    type QueryBuilderInstance,
} from "@fragiola/query-builder-angular/internal";

/** What the root shows. */
export interface RootState {
    /** a drag is under way (with `dragAndDrop()`) */
    readonly dragging: boolean;
}

/**
 * The query builder, on the element it renders in: `<div [queryBuilderRoot]="model">`. It owns the
 * engine of its model (the structure's keyboard, the focus after edits, the features), attaches it
 * to its element and gives its parts their per-node subscriptions (D5). The model is the app's,
 * created once: another model (or another list of features) is another query builder, which every
 * part reads again. `(announce)` hears the engine's announcements; `#qb="queryBuilderRoot"` gives
 * its `state()`. Zoneless: a change of the query renders before the next task.
 */
@Directive({
    selector: "[queryBuilderRoot]",
    exportAs: "queryBuilderRoot",
    providers: [
        {
            provide: QUERY_BUILDER_CONTEXT,
            useFactory: (): QueryBuilderContext => inject(QueryBuilderRoot),
        },
    ],
})
export class QueryBuilderRoot<T extends QueryBuilderTypes = QueryBuilderTypes>
    implements QueryBuilderContext
{
    /** the model (`createQueryBuilderModel`), created once by the app */
    readonly queryBuilderRoot = input.required<QueryBuilderModel<T>>();
    /**
     * the engine's features (`[dragAndDrop()]`), fixed for the engine's life: a new list of the
     * same features is the same engine
     */
    readonly features = input<readonly AnyFeature[] | undefined>(undefined);
    /** what the engine announces (a structural command, a drag's step), for the app's live region */
    readonly announce = output<Announcement>();

    private last: QueryBuilderInstance | undefined;
    private names = "";
    private readonly application = inject(ApplicationRef);
    private readonly errorHandler = inject(ErrorHandler);
    private queued = false;

    /**
     * the model's engine and store, which the parts read: another one for another model or another
     * list of features (not an app's API)
     */
    readonly instance: Signal<QueryBuilderInstance> = computed(() => {
        const model = this.queryBuilderRoot() as unknown as QueryBuilderModel;
        const features = this.features();
        const names = (features ?? []).map((feature) => feature.name).join();
        if (this.last?.model === model && this.names === names) {
            return this.last;
        }
        const engine = createQueryBuilderEngine(model, {
            features,
        }) as unknown as QueryBuilderEngine;
        this.names = names;
        this.last = { model, engine, store: createNodeStore(engine) };
        return this.last;
    });

    private readonly snapshot = nodeSnapshot(
        this,
        "root",
        () => "",
        ({ engine }) => ({
            dragging: !!(engine.get as (key: string) => unknown)("drag"),
        }),
    );

    /** what the root shows */
    readonly state: Signal<RootState> = computed(() =>
        beforeInputs({ dragging: false }, () => this.snapshot()[1]),
    );

    constructor() {
        const host = injectHost();
        const browser = inject(PLATFORM_ID) === "browser";
        bindAttributes(host, () => ({
            ...this.snapshot()[0],
            "data-dragging": this.state().dragging ? "" : undefined,
        }));
        effect((onCleanup) => {
            const { model, engine, store } = this.instance();
            untracked(() => {
                const stops = [
                    model.subscribe((event) => {
                        store.commit(event);
                        this.renderSoon();
                    }),
                    engine.adapter.subscribe(() => {
                        store.view();
                        this.renderSoon();
                    }),
                    engine.subscribe((announcement) =>
                        this.announce.emit(announcement),
                    ),
                ];
                if (browser) {
                    stops.push(engine.adapter.attach(host));
                    // another model keeps the views of the nodes it shares: a handle that kept
                    // the focus is the new engine's tab stop too
                    const id = host.ownerDocument.activeElement
                        ?.closest('[data-query-builder-part="handle"]')
                        ?.getAttribute("data-node-id");
                    if (id && host.contains(host.ownerDocument.activeElement)) {
                        engine.run("focus", { nodeId: id });
                    }
                }
                onCleanup(() => {
                    for (const stop of stops) stop();
                });
            });
        });
    }

    /**
     * Renders a change of the query before the next task (a microtask), as Vue flushes its own
     * (`../guidelines/architecture/core-and-adapters.md#an-angular-adapter-without-zonejs`):
     * zoneless Angular would render it in a later task, so a key press that moved a node would
     * still show the old view to whatever reads the page right after it. One render per root and
     * task, none once the application is destroyed; an error of that render goes to the app's
     * `ErrorHandler`, as one of Angular's own scheduled renders does.
     */
    private renderSoon(): void {
        if (this.queued) return;
        this.queued = true;
        queueMicrotask(() => {
            this.queued = false;
            if (this.application.destroyed) return;
            try {
                this.application.tick();
            } catch (error) {
                this.errorHandler.handleError(error);
            }
        });
    }
}
