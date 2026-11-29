// The hooks only the primitives and the part hooks call: the node a part belongs to, and the
// per-node snapshot every part renders from (D5).
import type {
    PartAttributes,
    PartName,
    QueryBuilderModel,
} from "@fragiola/query-builder";
import * as React from "react";
import {
    NodeContext,
    type QueryBuilderContextValue,
    useQueryBuilderContext,
} from "../context";

/** @internal `useLayoutEffect` in a browser, `useEffect` on the server (where it would warn) */
export const useIsomorphicLayoutEffect =
    typeof document > "u" ? React.useEffect : React.useLayoutEffect;

/** @internal the node a part is for: the one given, else the enclosing node's, else the root group */
export function useNodeId(nodeId: string | undefined): string {
    const { model } = useQueryBuilderContext();
    const enclosing = React.useContext(NodeContext);
    return nodeId ?? enclosing ?? model.get("query").id;
}

type Flat = Readonly<Record<string, unknown>>;

const same = (a: object, b: object) => {
    const keys = Object.keys(a);
    return (
        keys.length === Object.keys(b).length &&
        keys.every((key) => Object.is((a as Flat)[key], (b as Flat)[key]))
    );
};

interface Snapshot<S> {
    readonly context: QueryBuilderContextValue;
    readonly key: string;
    readonly value: readonly [PartAttributes, S];
}

/**
 * @internal what a part of a node shows: its attributes (from the engine, D9) and what `pick`
 * reads of the model or the engine. Read again only when the store says the node may have changed; kept (the
 * same object, so React skips the render) when nothing in it differs.
 */
export function useNodeSnapshot<S extends object>(
    part: PartName,
    nodeId: string,
    pick: (context: QueryBuilderContextValue) => S,
): readonly [PartAttributes, S] {
    const context = useQueryBuilderContext();
    const { store, engine } = context;
    const cache = React.useRef<Snapshot<S>>(null);
    const subscribe = React.useCallback(
        (listener: () => void) => store.subscribe(nodeId, listener),
        [store, nodeId],
    );
    const read = () => {
        const key = `${part} ${nodeId} ${store.version(nodeId)}`;
        const last = cache.current;
        if (last?.context === context && last.key === key) return last.value;
        const attributes = engine.get("part-attributes-by", { part, nodeId });
        const picked = pick(context);
        // each half kept when nothing in it differs: an unchanged half is the same object
        const kept = [
            last && same(last.value[0], attributes)
                ? last.value[0]
                : attributes,
            last && same(last.value[1], picked) ? last.value[1] : picked,
        ] as const;
        cache.current = {
            context,
            key,
            value:
                last && kept[0] === last.value[0] && kept[1] === last.value[1]
                    ? last.value
                    : kept,
        };
        return cache.current.value;
    };
    return React.useSyncExternalStore(subscribe, read, read);
}

/** @internal whether a boolean part attribute is present */
export const has = (attributes: PartAttributes, name: string) =>
    attributes[`data-${name}`] !== undefined;

/** What a control's part hook gives (D10): its state, its element's props and its command. */
export interface ControlResult<S, V> {
    readonly state: S;
    /** the part attributes and `disabled` (the value's adds `aria-invalid`): spread them */
    readonly props: {
        readonly [name: string]: string | number | boolean | undefined;
        readonly disabled: boolean;
        readonly "aria-invalid"?: boolean;
    };
    /** runs the control's command with a new value (refused, and ignored, when disabled) */
    readonly set: (value: V) => void;
}

/**
 * @internal a control of a node (D10): what `pick` reads of the node, the part's attributes, and a
 * stable `set` running `command` with `{ [idKey]: nodeId, [valueKey]: value }`.
 */
export function useControl<S extends { disabled: boolean }, V>(
    part: PartName,
    nodeId: string | undefined,
    pick: (model: QueryBuilderModel, nodeId: string) => S,
    command: string,
    idKey: string,
    valueKey: string,
): ControlResult<S, V> {
    const id = useNodeId(nodeId);
    const { model } = useQueryBuilderContext();
    const [attributes, state] = useNodeSnapshot(part, id, (each) =>
        pick(each.model, id),
    );
    const set = React.useCallback(
        (value: V) => {
            model.run(
                command as "rule.set-value",
                {
                    [idKey]: id,
                    [valueKey]: value,
                } as never,
            );
        },
        [model, id, command, idKey, valueKey],
    );
    return {
        state,
        props: {
            ...attributes,
            disabled: state.disabled,
            ...(part === "value" && {
                "aria-invalid": !!(state as { invalid?: boolean }).invalid,
            }),
        },
        set,
    };
}
