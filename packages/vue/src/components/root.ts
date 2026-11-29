import {
    type Announcement,
    type AnyFeature,
    createQueryBuilderEngine,
    type QueryBuilderEngine,
    type QueryBuilderModel,
    type QueryBuilderTypes,
} from "@fragiola/query-builder";
import {
    computed,
    defineComponent,
    h,
    onScopeDispose,
    provide,
    type Slot,
} from "vue";
import { useNodeSnapshot } from "../composables/internal";
import { type QueryBuilderContextValue, QueryBuilderKey } from "../context";
import { createNodeStore } from "../utils/node-store";
import {
    definePrimitive,
    type PrimitiveProps,
    type QueryBuilderComponent,
    type SlotFunction,
} from "../utils/primitive";
import {
    type AsProp,
    elementRef,
    onClient,
    type RenderSlot,
    renderElement,
} from "../utils/render";

/** What the root shows. */
export interface RootState {
    /** a drag is under way (with `dragAndDrop()`) */
    readonly dragging: boolean;
}

/** The props of `QueryBuilder.Root`. */
export interface RootProps<T extends QueryBuilderTypes = QueryBuilderTypes>
    extends PrimitiveProps {
    /**
     * the model (`createQueryBuilderModel`), created once by the app (in `setup`, never in a
     * reactive object): a new model identity is a new query builder (every part mounts again,
     * the focus is lost)
     */
    model: QueryBuilderModel<T>;
    /**
     * the engine's features (`[dragAndDrop()]`), fixed for the engine's life: a new list of the
     * same features is the same engine
     */
    features?: readonly AnyFeature[] | undefined;
}

/** The slots of `QueryBuilder.Root`. */
export interface RootSlots extends RenderSlot<RootState> {
    /** the query builder: the app composes `QueryBuilder.Group` and the rest inside */
    default?: SlotFunction<RootState>;
}

/** The events of `QueryBuilder.Root`. */
export type RootEmits = {
    /** what the engine announces (a structural command, a drag's step), for the app's live region */
    announce: (announcement: Announcement) => true;
};

/** The root's context and the key its element remounts on: one per model and features. */
interface Instance {
    readonly key: number;
    readonly context: QueryBuilderContextValue;
    readonly model: QueryBuilderModel;
    readonly names: string;
}

/** The root's element: it gives the context and reads the root part's attributes (a drag's state). */
const RootElement = defineComponent(
    (props: {
        context: QueryBuilderContextValue;
        as: AsProp | undefined;
        attrs: Record<string, unknown>;
        slots: { default?: Slot | undefined; render?: Slot | undefined };
        announce: (announcement: Announcement) => void;
    }) => {
        const { context } = props;
        const { model, engine, store } = context;
        provide(QueryBuilderKey, context);
        onClient(() => {
            const stops = [
                model.subscribe(store.commit),
                engine.adapter.subscribe(store.view),
                engine.subscribe((announcement) =>
                    props.announce(announcement),
                ),
            ];
            onScopeDispose(() => {
                for (const stop of stops) stop();
            });
        });
        const ref = elementRef((element) => engine.adapter.attach(element));
        const snapshot = useNodeSnapshot(
            "root",
            () => "",
            ({ engine }) => ({
                dragging: !!(engine.get as (key: string) => unknown)("drag"),
            }),
            context,
        );
        return () => {
            const [attributes, state] = snapshot.value;
            return renderElement({
                tag: "div",
                as: props.as,
                attrs: props.attrs,
                render: props.slots.render,
                state,
                ref,
                props: {
                    ...attributes,
                    "data-dragging": state.dragging ? "" : undefined,
                },
                children: () => props.slots.default?.(state),
            });
        };
    },
    {
        name: "QueryBuilderRootElement",
        props: ["context", "as", "attrs", "slots", "announce"],
    },
);

/**
 * The query builder: owns the engine of its model (the structure's keyboard, the focus after
 * edits, the features), attaches it to its element, and gives its parts their per-node
 * subscriptions (D5). It renders only its default slot: the app composes `QueryBuilder.Group` and
 * the rest inside. `@announce` hears the engine's announcements.
 */
export const Root: QueryBuilderComponent<RootProps, RootSlots, RootEmits> =
    definePrimitive<RootProps, RootSlots, RootEmits>(
        "Root",
        ["model", "features", "as"],
        (props, { attrs, slots, emit }) => {
            let key = 0;
            const instance = computed((last?: Instance): Instance => {
                const model = props.model as unknown as QueryBuilderModel;
                const { features } = props;
                const names = (features ?? [])
                    .map((feature) => feature.name)
                    .join();
                if (last?.model === model && last.names === names) return last;
                const engine = createQueryBuilderEngine(model, {
                    features,
                }) as unknown as QueryBuilderEngine;
                return {
                    key: ++key,
                    model,
                    names,
                    context: { model, engine, store: createNodeStore(engine) },
                };
            });
            const announce = (announcement: Announcement) =>
                emit("announce", announcement);
            return () =>
                h(RootElement, {
                    key: instance.value.key,
                    context: instance.value.context,
                    as: props.as,
                    attrs,
                    // a new object each render: Root renders again for a dynamic slot, and so
                    // must its element (Vue updates the slots object in place)
                    slots: { default: slots.default, render: slots.render },
                    announce,
                });
        },
        ["announce"],
    );
