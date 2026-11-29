import {
    type Announcement,
    type AnyFeature,
    createQueryBuilderEngine,
    type QueryBuilderEngine,
    type QueryBuilderModel,
    type QueryBuilderTypes,
} from "@fragiola/query-builder";
import * as React from "react";
import { QueryBuilderContext, type QueryBuilderContextValue } from "../context";
import { useIsomorphicLayoutEffect, useNodeSnapshot } from "../hooks/internal";
import { createNodeStore } from "../utils/node-store";
import { type DivPrimitiveProps, useRenderElement } from "../utils/use-render";

/** What the root shows. */
export interface RootState {
    /** a drag is under way (with `dragAndDrop()`) */
    readonly dragging: boolean;
}

/** The props of `QueryBuilder.Root`. */
export interface RootProps<
    T extends QueryBuilderTypes = QueryBuilderTypes,
    F extends readonly AnyFeature[] = [],
> extends DivPrimitiveProps<RootState> {
    /**
     * the model (`createQueryBuilderModel`), created once by the app (`useState`): a new model
     * identity is a new query builder (every part renders again, the focus is lost)
     */
    model: QueryBuilderModel<T>;
    /**
     * the engine's features (`[dragAndDrop()]`), fixed for the engine's life: a new list of the
     * same features is the same engine
     */
    features?: F | undefined;
    /** what the engine announces (a structural command, a drag's step), for the app's live region */
    onAnnounce?: ((announcement: Announcement) => void) | undefined;
    children?: React.ReactNode;
}

/** The root's own state: whether a drag is under way (a feature's read; none without it). */
const rootState = ({ engine }: QueryBuilderContextValue): RootState => ({
    dragging: !!(engine.get as (key: string) => unknown)("drag"),
});

/**
 * The query builder: owns the engine of its model (the structure's keyboard, the focus after
 * edits, the features), attaches it to its element, and gives its parts their per-node
 * subscriptions (D5). It renders only its children: the app composes `QueryBuilder.Group` and the
 * rest inside.
 */
export function Root<
    T extends QueryBuilderTypes = QueryBuilderTypes,
    const F extends readonly AnyFeature[] = [],
>(props: RootProps<T, F>) {
    const { model: typed, features, onAnnounce, children, ...rest } = props;
    const model = typed as unknown as QueryBuilderModel;
    const names = (features ?? []).map((feature) => feature.name).join();
    // biome-ignore lint/correctness/useExhaustiveDependencies: the features are read by name
    const context = React.useMemo<QueryBuilderContextValue>(() => {
        const engine = createQueryBuilderEngine(model, {
            features,
        }) as unknown as QueryBuilderEngine;
        return { model, engine, store: createNodeStore(engine) };
    }, [model, names]);
    const { engine, store } = context;
    const announce = React.useRef(onAnnounce);
    announce.current = onAnnounce;
    useIsomorphicLayoutEffect(() => {
        const stops = [
            model.subscribe(store.commit),
            engine.adapter.subscribe(store.view),
            engine.subscribe((announcement) =>
                announce.current?.(announcement),
            ),
        ];
        // the parts rendered before the subscriptions: they read their attributes again
        store.refresh();
        return () => {
            for (const stop of stops) stop();
        };
    }, [context]);
    const ref = React.useCallback(
        (element: HTMLElement | null) =>
            element ? engine.adapter.attach(element) : undefined,
        [engine],
    );
    return (
        <QueryBuilderContext.Provider value={context}>
            <RootElement rest={rest} rootRef={ref}>
                {children}
            </RootElement>
        </QueryBuilderContext.Provider>
    );
}

/** The root's element: it reads the root part's attributes (a drag's state) from the store. */
function RootElement(props: {
    rest: DivPrimitiveProps<RootState>;
    rootRef: React.RefCallback<HTMLElement>;
    children: React.ReactNode;
}) {
    const [attributes, state] = useNodeSnapshot("root", "", rootState);
    return useRenderElement("div", props.rest, {
        state,
        ref: props.rootRef,
        props: {
            ...attributes,
            "data-dragging": state.dragging ? "" : undefined,
            children: props.children,
        },
    });
}
