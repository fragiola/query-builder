// A command's definition: its name, the JSON Schemas of its payload and result, and its reducer,
// which edits the store or says why not. Descriptions are on their own subpath
// (`/command-descriptions`).

import type { QueryBuilderOptions } from "../config/config-types";
import type { ResolvedConfig } from "../config/resolve-fields";
import type { JsonSchema, ValidationIssue } from "../schema/json-schema";
import { id, obj } from "../schema/schema-builders";
import type { Store } from "../state/store";
import type {
    CommandError,
    CommandErrorCode,
    CommandName,
    CommandResult,
    PayloadOf,
    ResultOf,
} from "./command-types";

/** What a reducer reads and edits: the model's live state and configuration. */
export interface ModelCore {
    readonly store: Store;
    readonly config: ResolvedConfig;
    readonly options: QueryBuilderOptions;
    /** a new node's id: the payload's, else a fresh one */
    readonly createId: () => string;
    /** runs a command inside the running one (a batch's), through the middleware chain */
    readonly runInner: (
        command: string,
        payload: unknown,
        path: string,
    ) => CommandResult;
}

/** A command of the catalogue. */
export interface CommandDefinition<C extends CommandName = CommandName> {
    readonly name: C;
    readonly payloadSchema: JsonSchema;
    readonly resultSchema: JsonSchema;
    readonly reduce: (
        payload: PayloadOf<C>,
        core: ModelCore,
    ) => CommandResult<ResultOf<C>>;
}

/** The result schema most commands share: the id of the node changed or made. */
export const nodeResult = obj({ id: id() });

/** A command's success. */
export const ok = <V>(value: V) => ({ ok: true, value }) as const;

/** A command's failure. */
export function fail(
    code: CommandErrorCode,
    message: string,
    path?: string,
    issues?: readonly ValidationIssue[],
): { readonly ok: false; readonly error: CommandError } {
    return {
        ok: false,
        error: {
            code,
            message,
            ...(path && { path }),
            ...(issues && { issues }),
        },
    };
}

/**
 * Declares a command; its schemas keep their literal types for the type tests. The result schema
 * defaults to `nodeResult` (the id of the node changed or made), what most commands return.
 */
export const defineCommand = <
    C extends CommandName,
    const P extends JsonSchema,
    const R extends JsonSchema = typeof nodeResult,
>(
    definition: Omit<CommandDefinition<C>, "resultSchema"> & {
        readonly payloadSchema: P;
        readonly resultSchema?: R;
    },
) =>
    ({ resultSchema: nodeResult, ...definition }) as unknown as Omit<
        CommandDefinition<C>,
        "payloadSchema" | "resultSchema"
    > & {
        readonly payloadSchema: P;
        readonly resultSchema: R;
    };
