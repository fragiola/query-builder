// The commands' names, payloads and results (D3), typed by the app's registry. Types cost no bytes:
// the reducers and the schemas are the code.
import type { QueryBuilderTypes, ValueSource } from "../document/query-types";
import type { JsonValue, ValidationIssue } from "../schema/json-schema";

/** Where a node goes: a group, and its index there once placed. */
export interface Placement {
    readonly groupId: string;
    readonly index: number;
}

/** What most commands return: the id of the node they changed or made. */
export interface NodeResult {
    readonly id: string;
}

/** One command of a batch, or a command as untrusted JSON gives it (`dispatch`). */
export interface CommandEnvelope {
    readonly command: string;
    readonly payload?: JsonValue;
}

/** Every command: its payload and its result. */
export interface CommandMap<T extends QueryBuilderTypes = QueryBuilderTypes> {
    "rule.add": {
        payload: {
            groupId: string;
            index?: number;
            id?: string;
            field?: T["field"];
            operator?: T["operator"];
            value?: JsonValue;
        };
        result: NodeResult;
    };
    "group.add": {
        payload: {
            groupId: string;
            index?: number;
            id?: string;
            combinator?: T["combinator"];
            not?: boolean;
        };
        result: NodeResult;
    };
    "rule.set-field": {
        payload: { ruleId: string; field: T["field"] };
        result: NodeResult;
    };
    "rule.set-operator": {
        payload: { ruleId: string; operator: T["operator"] };
        result: NodeResult;
    };
    "rule.set-value": {
        payload: { ruleId: string; value: JsonValue };
        result: NodeResult;
    };
    "rule.set-value-source": {
        payload: { ruleId: string; valueSource: ValueSource };
        result: NodeResult;
    };
    "group.set-combinator": {
        payload: { groupId: string; combinator: T["combinator"] };
        result: NodeResult;
    };
    "group.set-not": {
        payload: { groupId: string; not: boolean };
        result: NodeResult;
    };
    "node.remove": { payload: { nodeId: string }; result: NodeResult };
    "node.move": {
        payload: { nodeId: string; to: Placement };
        result: NodeResult;
    };
    "node.clone": {
        payload: { nodeId: string; to?: Placement };
        result: NodeResult;
    };
    "node.group": {
        payload: { nodeId: string; id?: string; combinator?: T["combinator"] };
        result: NodeResult;
    };
    "group.ungroup": { payload: { groupId: string }; result: NodeResult };
    "node.shift": {
        payload: { nodeId: string; direction: "up" | "down" };
        result: NodeResult;
    };
    "node.set-disabled": {
        payload: { nodeId: string; disabled: boolean };
        result: NodeResult;
    };
    "node.set-muted": {
        payload: { nodeId: string; muted: boolean };
        result: NodeResult;
    };
    batch: {
        payload: { commands: CommandEnvelope[] };
        result: { results: JsonValue[] };
    };
}

/** A command's name. */
export type CommandName = keyof CommandMap;

/** A command's payload. */
export type PayloadOf<
    C extends CommandName,
    T extends QueryBuilderTypes = QueryBuilderTypes,
> = CommandMap<T>[C]["payload"];

/** A command's result value. */
export type ResultOf<
    C extends CommandName,
    T extends QueryBuilderTypes = QueryBuilderTypes,
> = CommandMap<T>[C]["result"];

/** Why a command did not run. */
export type CommandErrorCode =
    | "not_found"
    | "refused"
    | "vetoed"
    | "invalid_payload"
    | "middleware_error";

/** A command's failure: its code, a message and where (a JSON path), with the payload's issues. */
export interface CommandError {
    readonly code: CommandErrorCode;
    readonly message: string;
    readonly path?: string;
    readonly issues?: readonly ValidationIssue[];
}

/** What `run` and `check` return. */
export type CommandResult<V = unknown> =
    | { readonly ok: true; readonly value: V }
    | { readonly ok: false; readonly error: CommandError };
