// The composables only the primitives and the part composables call: the node a part belongs to,
// and the per-node snapshot every part renders from (D5).
import type {
    PartAttributes,
    PartName,
    QueryBuilderModel,
} from "@fragiola/query-builder";
import {
    type ComputedRef,
    computed,
    inject,
    type MaybeRefOrGetter,
    toValue,
} from "vue";
import {
    NodeKey,
    type QueryBuilderContextValue,
    useQueryBuilderContext,
} from "../context";

/** @internal the node a part is for: the one given, else the enclosing node's, else the root group */
export function useNodeId(
    nodeId: MaybeRefOrGetter<string | undefined>,
): () => string {
    const { model } = useQueryBuilderContext();
    const enclosing = inject(NodeKey, null);
    return () => toValue(nodeId) ?? enclosing?.() ?? model.get("query").id;
}

type Flat = Readonly<Record<string, unknown>>;

/** @internal two flat records hold the same values */
export const same = (a: object, b: object) => {
    const keys = Object.keys(a);
    return (
        keys.length === Object.keys(b).length &&
        keys.every((key) => Object.is((a as Flat)[key], (b as Flat)[key]))
    );
};

/** @internal a computed of `read`, its last object kept while nothing in it differs */
export function kept<S extends object>(read: () => S): ComputedRef<S> {
    return computed((last?: S) => {
        const next = read();
        return last && same(last, next) ? last : next;
    });
}

/**
 * @internal what a part of a node shows: its attributes (from the engine, D9) and what `pick`
 * reads of the model or the engine. Read again only when the store moves the node's version (or
 * the node id changes); each half kept (the same object, so nothing that reads it re-renders)
 * when nothing in it differs.
 */
export function useNodeSnapshot<S extends object>(
    part: PartName,
    nodeId: () => string,
    pick: (context: QueryBuilderContextValue, nodeId: string) => S,
    // the root's element gives the context it reads
    context = useQueryBuilderContext(),
): ComputedRef<readonly [PartAttributes, S]> {
    const { store, engine } = context;
    return computed((last?: readonly [PartAttributes, S]) => {
        const id = nodeId();
        store.version(id);
        // without the absent ones: `v-bind` of an `undefined` would hide what the app's own
        // component sets (a switch's `role`)
        const attributes: Record<string, string | number> = {};
        for (const [name, value] of Object.entries(
            engine.get("part-attributes-by", { part, nodeId: id }),
        )) {
            if (value !== undefined) attributes[name] = value;
        }
        const picked = pick(context, id);
        const next = [
            last && same(last[0], attributes) ? last[0] : attributes,
            last && same(last[1], picked) ? last[1] : picked,
        ] as const;
        return last && next[0] === last[0] && next[1] === last[1] ? last : next;
    });
}

/** @internal whether a boolean part attribute is present */
export const has = (attributes: PartAttributes, name: string) =>
    attributes[`data-${name}`] !== undefined;

/** What a control's composable gives (D10): its state, its element's props and its command. */
export interface ControlResult<S, V> {
    readonly state: ComputedRef<S>;
    /** the part attributes and `disabled` (the value's adds `aria-invalid`): `v-bind` them */
    readonly props: ComputedRef<{
        readonly [name: string]: string | number | boolean | undefined;
        readonly disabled: boolean;
        readonly "aria-invalid"?: boolean;
    }>;
    /** runs the control's command with a new value (refused, and ignored, when disabled) */
    readonly set: (value: V) => void;
}

/**
 * @internal a control of a node (D10): what `pick` reads of the node, the part's attributes, and a
 * `set` running `command` with `{ [idKey]: nodeId, [valueKey]: value }`.
 */
export function useControl<S extends { disabled: boolean }, V>(
    part: PartName,
    nodeId: MaybeRefOrGetter<string | undefined>,
    pick: (model: QueryBuilderModel, nodeId: string) => S,
    command: string,
    idKey: string,
    valueKey: string,
): ControlResult<S, V> {
    const id = useNodeId(nodeId);
    const { model } = useQueryBuilderContext();
    const snapshot = useNodeSnapshot(part, id, (each, nodeId) =>
        pick(each.model, nodeId),
    );
    const state = computed(() => snapshot.value[1]);
    return {
        state,
        props: kept(() => ({
            ...snapshot.value[0],
            disabled: state.value.disabled,
            ...(part === "value" && {
                "aria-invalid": !!(state.value as { invalid?: boolean })
                    .invalid,
            }),
        })),
        set: (value: V) => {
            model.run(
                command as "rule.set-value",
                { [idKey]: id(), [valueKey]: value } as never,
            );
        },
    };
}
