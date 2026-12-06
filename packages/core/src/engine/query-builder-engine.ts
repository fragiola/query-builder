// The engine (D8, D9, D11): one query builder on screen. It holds what depends on the screen (the
// structure's tab stop, focus after edits), turns the model's commits into announcements as data,
// adds the view's state to the part attributes, and runs the installed features. It reaches the DOM
// only through the attached root element; it changes the model only by running commands.
import type { CommandResult } from "../commands/command-types";
import { fail, ok } from "../commands/define";
import type { QueryBuilderTypes, QueryNode } from "../document/query-types";
import type {
    AnyFeature,
    EngineKit,
    FeatureParts,
} from "../features/feature-types";
import { FEATURE_KEYS } from "../features/keys";
import type {
    CommandEvent,
    Middleware,
    QueryBuilderModel,
} from "../model/query-builder-model";
import type { PartName } from "../parts/part-attributes";
import type {
    Announcement,
    EngineGetMap,
    EngineIsMap,
    EngineRunMap,
} from "./engine-types";

type UnionToIntersection<U> = (
    U extends unknown
        ? (u: U) => void
        : never
) extends (i: infer I) => void
    ? I
    : never;

/** The engine actions of the installed features. */
export type FeatureRunOf<F extends readonly AnyFeature[]> = UnionToIntersection<
    NonNullable<F[number]["types"]>["run"]
> & {};

/** The engine reads of the installed features. */
export type FeatureGetOf<F extends readonly AnyFeature[]> = UnionToIntersection<
    NonNullable<F[number]["types"]>["get"]
> & {};

type PayloadArg<P> = P extends undefined ? [] : [P];

/** A query builder on screen: the five verbs, typed with the installed features' keys. */
export interface QueryBuilderEngine<
    T extends QueryBuilderTypes = QueryBuilderTypes,
    F extends readonly AnyFeature[] = [],
> {
    run<K extends keyof (EngineRunMap & FeatureRunOf<F>)>(
        key: K,
        ...payload: PayloadArg<(EngineRunMap & FeatureRunOf<F>)[K]>
    ): CommandResult;
    can<K extends keyof (EngineRunMap & FeatureRunOf<F>)>(
        key: K,
        ...payload: PayloadArg<(EngineRunMap & FeatureRunOf<F>)[K]>
    ): boolean;
    check<K extends keyof (EngineRunMap & FeatureRunOf<F>)>(
        key: K,
        ...payload: PayloadArg<(EngineRunMap & FeatureRunOf<F>)[K]>
    ): CommandResult;
    get<K extends keyof (EngineGetMap & FeatureGetOf<F>)>(
        key: K,
        ...payload: PayloadArg<
            (EngineGetMap & FeatureGetOf<F>)[K] extends { payload: infer P }
                ? P
                : never
        >
    ): (EngineGetMap & FeatureGetOf<F>)[K] extends { result: infer R }
        ? R
        : never;
    is<K extends keyof EngineIsMap>(
        key: K,
        ...payload: PayloadArg<EngineIsMap[K]>
    ): boolean;
    /** the announcements, for the app's live region; returns the unsubscription */
    subscribe(listener: (announcement: Announcement) => void): () => void;
    /** what only an adapter calls */
    readonly adapter: {
        /** binds the root element (`ownerDocument`/`defaultView` are its); returns the detach */
        attach(root: HTMLElement): () => void;
        /** after a render: focuses a node that was waiting for its handle */
        flush(): void;
        /** listens to view changes (the tab stop, a drag): the parts read their attributes again */
        subscribe(listener: () => void): () => void;
        readonly model: QueryBuilderModel<T>;
    };
}

/** The options of `createQueryBuilderEngine`. */
export interface QueryBuilderEngineOptions<F extends readonly AnyFeature[]> {
    /** the features, fixed for the engine's life */
    readonly features?: F;
}

const HANDLE = '[data-query-builder-part="handle"]';

/** A set of listeners: `add` returns the removal, `emit` calls each. */
function listenersOf<A extends unknown[]>() {
    const set = new Set<(...args: A) => void>();
    return {
        add(listener: (...args: A) => void) {
            set.add(listener);
            return () => {
                set.delete(listener);
            };
        },
        emit(...args: A) {
            for (const listener of [...set]) listener(...args);
        },
    };
}

/** Makes the engine of a model, with its features. */
export function createQueryBuilderEngine<
    T extends QueryBuilderTypes = QueryBuilderTypes,
    const F extends readonly AnyFeature[] = [],
>(
    model: QueryBuilderModel<T>,
    options: QueryBuilderEngineOptions<F> = {},
): QueryBuilderEngine<T, F> {
    const base = model as unknown as QueryBuilderModel;
    let root: HTMLElement | undefined;
    let active: string | undefined;
    let pending: string | undefined;
    const views = listenersOf<[]>();
    const announcements = listenersOf<[Announcement]>();
    const flush = () => {
        // every mounted handle asks: nothing waiting for the focus is no lookup
        if (pending === undefined) return;
        const element = [
            ...(root?.querySelectorAll<HTMLElement>(HANDLE) ?? []),
        ].find((each) => each.getAttribute("data-node-id") === pending);
        if (element) {
            pending = undefined;
            element.focus();
        }
    };
    const focus = (nodeId: string) => {
        active = pending = nodeId;
        flush();
        views.emit();
    };
    const order = () => {
        const ids: string[] = [];
        const visit = (node: QueryNode) => {
            ids.push(node.id);
            if (node.type === "group") node.rules.forEach(visit);
        };
        visit(base.get("query"));
        return ids;
    };
    const kit: EngineKit = {
        model: base,
        root: () => root,
        focus,
        changed: views.emit,
        announce: announcements.emit,
    };
    const parts: FeatureParts[] = (options.features ?? []).map((feature) =>
        feature.setup(kit),
    );
    const featureRun = Object.assign({}, ...parts.map((part) => part.run));
    const featureGet = Object.assign({}, ...parts.map((part) => part.get));
    // the tab stop: the node last focused, while it exists, else the root
    const activeId = () =>
        active && base.get("node-by", { id: active })
            ? active
            : base.get("query").id;

    /**
     * Where the focus was when the command started (an adapter may render before the commit is
     * heard): the id of the node holding it, `true` inside the builder but in no node, or false.
     */
    let focusBefore: string | boolean = false;
    /** Where the focus goes after a removal: the next sibling, else the previous, else the parent. */
    let afterRemoval: string | undefined;
    const noteFocus: Middleware = (context, next) => {
        const focused = root?.ownerDocument.activeElement;
        if (!context.dryRun) {
            focusBefore =
                !!root?.contains(focused ?? null) &&
                (focused
                    ?.closest("[data-node-id]")
                    ?.getAttribute("data-node-id") ||
                    true);
            if (context.command === "node.remove") {
                const { nodeId } = context.payload;
                const parent = base.get("node-parent-by", { nodeId });
                const rules = parent?.rules ?? [];
                const at = rules.findIndex((child) => child.id === nodeId);
                afterRemoval = (rules[at + 1] ?? rules[at - 1] ?? parent)?.id;
            }
        }
        return next();
    };

    /** A commit, while attached: its announcement, and where the focus goes (D8). */
    const onCommit = ({ command, result }: CommandEvent) => {
        const nodeId = (result as { id?: string }).id;
        if (!nodeId || /set-|batch/.test(command)) return;
        kit.announce({ kind: command, nodeId });
        // the focus was somewhere else on the page: it stays there; or in a node still there
        if (
            !focusBefore ||
            (command === "node.remove" &&
                focusBefore !== true &&
                base.get("node-by", { id: focusBefore }))
        ) {
            return;
        }
        const target = command === "node.remove" ? afterRemoval : nodeId;
        if (target && !/\.(move|shift)/.test(command)) focus(target);
    };

    /** Runs (or, dry, checks) an engine action. */
    const act = (
        key: string,
        payload: unknown,
        dry: boolean,
    ): CommandResult => {
        const action = featureRun[key] as
            | ((payload: unknown, dry: boolean) => CommandResult)
            | undefined;
        if (action) return action(payload, dry);
        if (key !== "focus") {
            const owner = Object.keys(FEATURE_KEYS).find((name) =>
                FEATURE_KEYS[name]?.includes(key),
            );
            return fail(
                "not_found",
                owner
                    ? `"${key}" requires the ${owner}() feature`
                    : `no command "${key}"`,
            );
        }
        // focusing a node that is not there does nothing: the tab stop stays where it was
        const { nodeId } = payload as { nodeId: string };
        if (!dry && base.get("node-by", { id: nodeId })) focus(nodeId);
        return ok({ id: nodeId });
    };

    const engine = {
        run: (key: string, payload?: unknown) => act(key, payload, false),
        can: (key: string, payload?: unknown) => act(key, payload, true).ok,
        check: (key: string, payload?: unknown) => act(key, payload, true),
        get(key: string, payload?: { part: PartName; nodeId?: string }) {
            if (key === "active-node-id") return activeId();
            if (key !== "part-attributes-by") return featureGet[key]?.(payload);
            const { part, nodeId } = payload as {
                part: PartName;
                nodeId?: string;
            };
            const attributes: Record<string, string | number | undefined> = {
                ...base.get("part-attributes-by", { part, nodeId }),
            };
            if (part === "handle")
                attributes.tabindex = nodeId === activeId() ? 0 : -1;
            for (const each of parts)
                each.attributes?.(part, nodeId, attributes);
            return attributes;
        },
        is: () => false,
        subscribe: announcements.add,
        adapter: Object.freeze({
            model,
            flush,
            subscribe: views.add,
            attach(element: HTMLElement) {
                root = element;
                const handleId = (event: Event) => {
                    const target = event.target as Element | null;
                    return target?.matches?.(HANDLE)
                        ? target.getAttribute("data-node-id")
                        : null;
                };
                const listeners: [string, (event: never) => void][] = [
                    [
                        "keydown",
                        (event: KeyboardEvent) => {
                            const nodeId = handleId(event);
                            if (!nodeId || event.defaultPrevented) return;
                            const ids = order();
                            const at = ids.indexOf(nodeId);
                            const node = base.get("node-by", { id: nodeId });
                            const next = parts.some((each) =>
                                each.keydown?.(event, nodeId),
                            )
                                ? null
                                : {
                                      ArrowDown: ids[at + 1],
                                      ArrowUp: ids[at - 1],
                                      Home: ids[0],
                                      End: ids.at(-1),
                                      ArrowLeft: base.get("node-parent-by", {
                                          nodeId,
                                      })?.id,
                                      ArrowRight:
                                          node?.type === "group"
                                              ? node.rules[0]?.id
                                              : undefined,
                                  }[event.key];
                            if (next !== undefined) {
                                event.preventDefault();
                                if (next !== null) focus(next);
                            }
                        },
                    ],
                    [
                        "focusin",
                        (event: FocusEvent) => {
                            const nodeId = handleId(event);
                            if (nodeId && nodeId !== active) {
                                active = nodeId;
                                views.emit();
                            }
                        },
                    ],
                ];
                for (const [type, listener] of listeners) {
                    element.addEventListener(type, listener as EventListener);
                }
                const detachParts = [
                    base.subscribe(onCommit),
                    base.use(noteFocus),
                    ...parts.map((each) => each.attach?.(element)),
                ];
                return () => {
                    for (const [type, listener] of listeners) {
                        element.removeEventListener(
                            type,
                            listener as EventListener,
                        );
                    }
                    for (const detach of detachParts) detach?.();
                    root = undefined;
                };
            },
        }),
    };
    return Object.freeze(engine) as unknown as QueryBuilderEngine<T, F>;
}
