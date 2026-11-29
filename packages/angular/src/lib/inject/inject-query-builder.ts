import { computed, type Signal } from "@angular/core";
import type {
    AnyFeature,
    QueryBuilderEngine,
    QueryBuilderModel,
    QueryBuilderTypes,
} from "@fragiola/query-builder";
import { injectContext } from "@fragiola/query-builder-angular/internal";

/** What `injectQueryBuilder` gives: the root's model and engine, typed by the caller. */
export interface InjectQueryBuilderResult<
    T extends QueryBuilderTypes = QueryBuilderTypes,
    F extends readonly AnyFeature[] = [],
> {
    /** the root's model: `model().run("rule.add", { groupId })`, `model().can(…)` */
    readonly model: Signal<QueryBuilderModel<T>>;
    /** the root's engine: `engine().run("focus", { nodeId })`, a feature's keys */
    readonly engine: Signal<QueryBuilderEngine<T, F>>;
}

/**
 * The enclosing `[queryBuilderRoot]`'s model and engine, for the app's own buttons and the
 * engine's verbs; another model on the root is another value. Pass the registry as the type
 * argument (`injectQueryBuilder<Types>()`): a child cannot infer it through injection. Call it in
 * an injection context. It holds no node state: what reads it renders again only for another
 * model.
 */
export function injectQueryBuilder<
    T extends QueryBuilderTypes = QueryBuilderTypes,
    F extends readonly AnyFeature[] = [],
>(): InjectQueryBuilderResult<T, F> {
    const { instance } = injectContext();
    return {
        model: computed(
            () => instance().model as unknown as QueryBuilderModel<T>,
        ),
        engine: computed(
            () => instance().engine as unknown as QueryBuilderEngine<T, F>,
        ),
    };
}
