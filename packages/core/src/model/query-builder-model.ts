// The model (`../guidelines/architecture/model-api.md`): the query and its rules behind the five
// verbs, a command bus with middleware and events. Only `run` changes the state; a command never
// throws on bad input, and a failed one (a batch's later command, a dry run) leaves nothing behind.

import { envelopeSchema } from "../commands/batch";
import { CATALOGUE } from "../commands/catalogue";
import type {
    CommandEnvelope,
    CommandMap,
    CommandName,
    CommandResult,
    PayloadOf,
    ResultOf,
} from "../commands/command-types";
import { fail, type ModelCore } from "../commands/define";
import { normalValue } from "../commands/values";
import type { QueryBuilderOptions } from "../config/config-types";
import { resolveConfig } from "../config/resolve-fields";
import { loadQuery } from "../document/load-query";
import { QueryBuilderValidationError } from "../document/query-builder-validation-error";
import type {
    Group,
    QueryBuilderTypes,
    QueryDocumentJson,
} from "../document/query-types";
import type { JsonSchema } from "../schema/json-schema";
import { validateSchema } from "../schema/validate-schema";
import {
    type Caches,
    type GetMap,
    getters,
    type IsMap,
    questions,
} from "../state/queries";
import type { Store } from "../state/store";
import { freeze } from "../state/store";

/** The options of `run`: a step of a continuous gesture, free data for middleware and listeners. */
export interface RunOptions {
    readonly transient?: boolean;
    readonly meta?: unknown;
}

/** What a middleware sees: the command (narrowing its payload, which it may rewrite) and more. */
export type MiddlewareContext<T extends QueryBuilderTypes = QueryBuilderTypes> =
    {
        [C in CommandName]: {
            readonly command: C;
            /** rewritable: the rewritten payload is validated again */
            payload: PayloadOf<C, T>;
        };
    }[CommandName] & {
        /** the committed root, before this command */
        readonly state: Group<T>;
        /** reads as the command sees it (inside a batch, after its previous commands) */
        readonly get: QueryBuilderModel<T>["get"];
        readonly meta: unknown;
        readonly transient: boolean;
        /** `can`, `check` or a drag's hover: no side effects */
        readonly dryRun: boolean;
    };

/** A middleware: runs outermost first; `next()` runs the rest and returns the result. */
export type Middleware<T extends QueryBuilderTypes = QueryBuilderTypes> = {
    m(context: MiddlewareContext<T>, next: () => CommandResult): CommandResult;
}["m"];

/** What a listener hears, once per commit. */
export interface CommandEvent<T extends QueryBuilderTypes = QueryBuilderTypes> {
    readonly command: string;
    readonly payload: unknown;
    readonly result: unknown;
    readonly before: Group<T>;
    readonly after: Group<T>;
    readonly transient: boolean;
    readonly meta: unknown;
    /** a batch's commands */
    readonly commands?: readonly CommandEnvelope[];
}

/** The `get` payload argument: none for a key that takes none. */
type PayloadArg<P> = P extends undefined ? [] : [P];

/** The query builder's model: the five verbs, middleware, events and untrusted JSON. */
export interface QueryBuilderModel<
    T extends QueryBuilderTypes = QueryBuilderTypes,
> {
    run<C extends CommandName>(
        command: C,
        payload: PayloadOf<C, T>,
        options?: RunOptions,
    ): CommandResult<ResultOf<C, T>>;
    can<C extends CommandName>(command: C, payload: PayloadOf<C, T>): boolean;
    check<C extends CommandName>(
        command: C,
        payload: PayloadOf<C, T>,
    ): CommandResult<ResultOf<C, T>>;
    get<K extends keyof GetMap<T>>(
        key: K,
        ...payload: PayloadArg<GetMap<T>[K]["payload"]>
    ): GetMap<T>[K]["result"];
    is<K extends keyof IsMap>(
        key: K,
        ...payload: PayloadArg<IsMap[K]>
    ): boolean;
    /** adds a middleware; returns its removal */
    use(middleware: Middleware<T>): () => void;
    /** listens to every commit; returns the unsubscription */
    subscribe(listener: (event: CommandEvent<T>) => void): () => void;
    /** runs a command given as untrusted JSON (`{ command, payload }`), validated first */
    dispatch(envelope: unknown, options?: RunOptions): CommandResult;
}

/** A middleware's refusal. */
export const veto = (message: string) => fail("vetoed", message);

/** The `invalid_payload` failure of a value against its schema, if it does not fit. */
function invalid(value: unknown, schema: JsonSchema, path = "") {
    const issues = validateSchema(value, schema, path);
    const [first] = issues;
    return (
        first &&
        fail(
            "invalid_payload",
            `${first.path || "the payload"} ${first.message}`,
            first.path,
            issues,
        )
    );
}

/** Adds to a set, returning the removal (`use`, `subscribe`). */
const adder =
    <V>(set: Set<V>) =>
    (value: V) => {
        set.add(value);
        return () => {
            set.delete(value);
        };
    };

/**
 * Loads a document (D1) with the app's configuration (D2): throws a `QueryBuilderValidationError`
 * with every issue when the document is invalid.
 */
export function createQueryBuilderModel<
    T extends QueryBuilderTypes = QueryBuilderTypes,
>(
    json: QueryDocumentJson<T>,
    options: QueryBuilderOptions<T>,
): QueryBuilderModel<T> {
    const opts = options as unknown as QueryBuilderOptions;
    const config = resolveConfig(opts);
    let count = 0;
    let live: Store | undefined;
    // the default ids: a counter, skipping the ids the query already has
    const createId =
        opts.createId ??
        (() => {
            let next: string;
            do next = `n${(++count).toString(36)}`;
            while (live?.nodes.has(next));
            return next;
        });
    const { store, issues } = loadQuery(json, {
        combinators: config.combinators,
        createId,
        ruleValue: (rule) => normalValue(config, rule, rule.value),
    });
    live = store;
    if (issues.length > 0) throw new QueryBuilderValidationError(issues);
    const middleware = new Set<Middleware>();
    const listeners = new Set<(event: CommandEvent) => void>();
    let flags = { meta: undefined as unknown, transient: false, dryRun: false };
    let running = false;
    let dry = 0;
    const core: ModelCore = {
        store,
        config,
        options: opts,
        // a dry run (`can`, `check`, a drag's hover) never asks the app for an id
        createId: () => (flags.dryRun ? `\u0000${++dry}` : createId()),
        runInner: (command, payload, path) => execute(command, payload, path),
    };
    const caches: Caches = {
        validation: new WeakMap(),
        controls: new WeakMap(),
    };
    const read = getters(core, caches, CATALOGUE);
    const ask = questions(core, caches);
    let committed = store.root;

    function execute(
        command: string,
        payload: unknown,
        path: string,
    ): CommandResult {
        const definition = CATALOGUE.find((each) => each.name === command);
        if (!definition) {
            return fail(
                "not_found",
                `no command "${command}"`,
                path || undefined,
            );
        }
        const chain = [...middleware];
        const context = {
            command,
            payload,
            state: committed,
            get: model.get,
            ...flags,
        } as MiddlewareContext;
        const step = (i: number): CommandResult => {
            const each = chain[i];
            if (each) {
                try {
                    return each(context, () => step(i + 1));
                } catch (error) {
                    return fail(
                        "middleware_error",
                        String(error),
                        path || undefined,
                    );
                }
            }
            return (
                (context.payload !== payload &&
                    invalid(context.payload, definition.payloadSchema, path)) ||
                definition.reduce(context.payload as never, core)
            );
        };
        return invalid(payload, definition.payloadSchema, path) || step(0);
    }

    function runCommand(
        command: string,
        payload: unknown,
        options: RunOptions | undefined,
        dryRun: boolean,
    ): CommandResult {
        if (running) return fail("refused", "a command is running");
        running = true;
        const before = store.root;
        const log: (() => void)[] = [];
        store.log = log;
        flags = {
            meta: options?.meta,
            transient: options?.transient ?? false,
            dryRun,
        };
        let result: CommandResult | undefined;
        try {
            result = execute(command, payload, "");
        } finally {
            if (!result?.ok || dryRun) {
                for (const undo of log.reverse()) undo();
                store.root = before;
            }
            store.log = undefined;
            running = false;
        }
        if (result.ok && store.root !== before) {
            committed = store.root;
            const event: CommandEvent = {
                command,
                payload,
                result: result.value,
                before,
                after: committed,
                transient: flags.transient,
                meta: flags.meta,
                ...(command === "batch" && {
                    commands: (payload as CommandMap["batch"]["payload"])
                        .commands,
                }),
            };
            for (const listener of [...listeners]) listener(event);
        }
        return result;
    }

    const check = (command: string, payload: unknown) =>
        runCommand(command, payload, undefined, true);
    const model = freeze({
        run: (command: string, payload: unknown, options?: RunOptions) =>
            runCommand(command, payload, options, false),
        can: (command: string, payload: unknown) => check(command, payload).ok,
        check,
        get: (key: keyof GetMap, payload?: unknown) =>
            (read[key] as (payload: unknown) => unknown)?.(payload),
        is: (key: keyof IsMap, payload?: unknown) =>
            (ask[key] as (payload: unknown) => boolean)?.(payload) ?? false,
        use: adder(middleware),
        subscribe: adder(listeners),
        dispatch(envelope: unknown, options?: RunOptions) {
            return (
                invalid(envelope, envelopeSchema) ||
                runCommand(
                    (envelope as CommandEnvelope).command,
                    (envelope as CommandEnvelope).payload,
                    options,
                    false,
                )
            );
        },
    });
    return model as unknown as QueryBuilderModel<T>;
}
