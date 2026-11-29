import type {
    AnyFeature,
    QueryBuilderEngine,
    QueryBuilderModel,
    QueryBuilderTypes,
} from "@fragiola/query-builder";
import { useQueryBuilderContext } from "../context";

/** What `useQueryBuilder` gives: the root's model and engine, typed by the caller. */
export interface UseQueryBuilderResult<
    T extends QueryBuilderTypes = QueryBuilderTypes,
    F extends readonly AnyFeature[] = [],
> {
    readonly model: QueryBuilderModel<T>;
    readonly engine: QueryBuilderEngine<T, F>;
}

/**
 * The enclosing `QueryBuilder.Root`'s model and engine, for the app's own buttons (`model.run`,
 * `model.can`) and the engine's verbs (`engine.run("focus", …)`, a feature's keys). Call it in
 * `setup`. It is no reactive state: a component that calls it re-renders only for its own reasons.
 */
export function useQueryBuilder<
    T extends QueryBuilderTypes = QueryBuilderTypes,
    F extends readonly AnyFeature[] = [],
>(): UseQueryBuilderResult<T, F> {
    const { model, engine } = useQueryBuilderContext();
    return { model, engine } as unknown as UseQueryBuilderResult<T, F>;
}
