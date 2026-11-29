// A part's wiring (packages/vue's `useNodeSnapshot` and `useControl`, in Angular's terms): what a
// part of a node shows, read again only when the store moves its node's version, each half kept
// (the same object, so nothing that reads it runs again) while nothing in it differs; and the
// attributes it keeps on its element, written by an effect, never a host binding: a host binding is
// part of the app's view, which a change would render again whole.
import {
    computed,
    ElementRef,
    effect,
    inject,
    type Signal,
    untracked,
} from "@angular/core";
import type {
    PartAttributes,
    PartName,
    QueryBuilderModel,
} from "@fragiola/query-builder";
import {
    injectContext,
    injectNodeId,
    type QueryBuilderContext,
    type QueryBuilderInstance,
} from "./context";

/** An element's attributes: `undefined` leaves one out. */
export type Attributes = Readonly<Record<string, string | number | undefined>>;

type Flat = Readonly<Record<string, unknown>>;

/** two flat records hold the same values */
export const same = (a: object, b: object) => {
    const keys = Object.keys(a);
    return (
        keys.length === Object.keys(b).length &&
        keys.every((key) => Object.is((a as Flat)[key], (b as Flat)[key]))
    );
};

/** a computed of `read`, its last object kept while nothing in it differs */
export const kept = <S extends object>(read: () => S): Signal<S> =>
    computed(read, { equal: same });

/** the host element of the directive being created */
export const injectHost = (): HTMLElement => inject(ElementRef).nativeElement;

/**
 * what a part of a node shows: its attributes (from the engine, D9, without the absent
 * ones) and what `pick` reads of the instance.
 */
export function nodeSnapshot<S extends object>(
    context: QueryBuilderContext,
    part: PartName,
    nodeId: () => string,
    pick: (instance: QueryBuilderInstance, nodeId: string) => S,
): Signal<readonly [PartAttributes, S]> {
    let last: readonly [PartAttributes, S] | undefined;
    return computed(() => {
        const instance = context.instance();
        const id = nodeId();
        instance.store.version(id);
        const attributes: Record<string, string | number> = {};
        for (const [name, value] of Object.entries(
            instance.engine.get("part-attributes-by", { part, nodeId: id }),
        )) {
            if (value !== undefined) attributes[name] = value;
        }
        const picked = pick(instance, id);
        const next = [
            last && same(last[0], attributes) ? last[0] : attributes,
            last && same(last[1], picked) ? last[1] : picked,
        ] as const;
        last = last && next[0] === last[0] && next[1] === last[1] ? last : next;
        return last;
    });
}

/** whether a boolean part attribute is present */
export const has = (attributes: PartAttributes, name: string) =>
    attributes[`data-${name}`] !== undefined;

/**
 * keeps `attributes` on `element`: sets the ones given, removes the ones no longer given
 * (an attribute the app writes itself under another name is never touched)
 */
export function bindAttributes(
    element: Element,
    attributes: () => Attributes,
): void {
    let applied: Attributes = {};
    effect(() => {
        const next = attributes();
        untracked(() => {
            for (const name in applied) {
                if (next[name] === undefined) element.removeAttribute(name);
            }
            for (const name in next) {
                const value = next[name];
                if (value !== undefined && value !== applied[name]) {
                    element.setAttribute(name, String(value));
                }
            }
            applied = next;
        });
    });
}

/** a part's attributes, the node's state from them, and its host kept up to date */
export function bindPart<S extends object>(
    part: PartName,
    given: () => string | undefined,
    pick: (instance: QueryBuilderInstance, nodeId: string) => S,
    extra?: (snapshot: readonly [PartAttributes, S]) => Attributes,
    host: Element | null = injectHost(),
    own: boolean | "item" = false,
) {
    const context = injectContext();
    const nodeId = injectNodeId(given, context, own);
    const snapshot = nodeSnapshot(context, part, nodeId, pick);
    if (host) {
        bindAttributes(host, () =>
            extra ? { ...snapshot()[0], ...extra(snapshot()) } : snapshot()[0],
        );
    }
    return { context, nodeId, snapshot };
}

/** What a control gives (D10): its state, its element's attributes and its command. */
export interface ControlResult<S, V> {
    readonly state: Signal<S>;
    /**
     * the part attributes, `disabled` (present or absent) and (the value's) `aria-invalid`, as the
     * element takes them: no absent key
     */
    readonly props: Signal<Attributes>;
    /** runs the control's command with a new value (refused, and ignored, when disabled) */
    readonly set: (value: V) => void;
}

/**
 * a control of a node (D10): what `pick` reads of the node, the part's attributes with
 * `disabled` (and `aria-invalid`), and a `set` running `command` with
 * `{ [idKey]: nodeId, [valueKey]: value }`; kept on `host` when given (a directive's).
 */
export function bindControl<S extends { disabled: boolean }, V>(
    part: PartName,
    given: () => string | undefined,
    pick: (model: QueryBuilderModel, nodeId: string) => S,
    command: string,
    idKey: string,
    valueKey: string,
    host: Element | null,
): ControlResult<S, V> {
    const { context, nodeId, snapshot } = bindPart(
        part,
        given,
        (instance, id) => pick(instance.model, id),
        undefined,
        null,
    );
    const state = computed(() => snapshot()[1]);
    const props = kept(() => ({
        ...snapshot()[0],
        ...(state().disabled && { disabled: "" }),
        ...(part === "value" && {
            "aria-invalid": String(
                !!(state() as { invalid?: boolean }).invalid,
            ),
        }),
    }));
    if (host) bindAttributes(host, props);
    return {
        state,
        props,
        set: (value: V) => {
            untracked(context.instance).model.run(
                command as "rule.set-value",
                { [idKey]: nodeId(), [valueKey]: value } as never,
            );
        },
    };
}

/**
 * what `read` returns, or `fallback` while a required input it reads is not set yet (a
 * binding on the part's own element may read its state before Angular sets its inputs, NG0950)
 */
export function beforeInputs<V>(fallback: V, read: () => V): V {
    try {
        return read();
    } catch (error) {
        if ((error as { code?: unknown } | null)?.code === -950) {
            return fallback;
        }
        throw error;
    }
}
