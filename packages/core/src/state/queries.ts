// The model's `get` and `is` keys: every read is a key (`../guidelines/architecture/model-api.md`).
// Each reads the live store, so a middleware's `ctx.get` inside a batch sees what the batch did so
// far. What a read builds is memoised by the identity of what it reads.
import type { CommandDefinition, ModelCore } from "../commands/define";
import { isDisabled } from "../commands/rules";
import type {
    Arity,
    FieldOption,
    FieldOptionGroup,
} from "../config/config-types";
import { arityOf, editorOf, type ValueEditor } from "../config/resolve-fields";
import type {
    Group,
    QueryBuilderTypes,
    QueryDocument,
    QueryNode,
    Rule,
    ValueSource,
} from "../document/query-types";
import type { JsonSchema, JsonValue } from "../schema/json-schema";
import { type NodeValidation, validateNode } from "../validation/validate-node";
import { ancestorIds, childIdsOf } from "./store";

/** A command as `get("commands")` lists it: its name and the JSON Schemas of its payload and result. */
export interface CommandSchemas {
    readonly name: string;
    readonly payloadSchema: JsonSchema;
    readonly resultSchema: JsonSchema;
}

/** The state of a rule's controls (D10): what each control shows and offers. */
export interface RuleControls<T extends QueryBuilderTypes = QueryBuilderTypes> {
    /** the rule or an ancestor is disabled: every control is */
    readonly disabled: boolean;
    readonly invalid: boolean;
    readonly field: {
        readonly value: T["field"];
        readonly options: readonly T["field"][];
    };
    readonly operator: {
        readonly value: T["operator"];
        readonly options: readonly T["operator"][];
    };
    readonly valueSource: {
        readonly value: ValueSource;
        readonly options: readonly ValueSource[];
    };
    readonly value: {
        readonly value: JsonValue;
        /** the control the datatype calls for (`none` for a null check) */
        readonly editor: ValueEditor;
        /** how many values: 1, 2 for between, n for in, 0 for a null check */
        readonly arity: Arity;
        /** a select's options, or the fields a `field` value source may name */
        readonly options: readonly (FieldOption | FieldOptionGroup)[];
    };
}

/** The `get` keys: each one's payload and result. */
export interface GetMap<T extends QueryBuilderTypes = QueryBuilderTypes> {
    /** the document, for storage or a server: `{ version: 1, query }` */
    "query-json": { payload: undefined; result: QueryDocument<T> };
    /** the root group */
    query: { payload: undefined; result: Group<T> };
    "node-by": { payload: { id: string }; result: QueryNode<T> | undefined };
    "node-parent-by": {
        payload: { nodeId: string };
        result: Group<T> | undefined;
    };
    /** a node's position from the root (`[0, 2]`: the root's first child's third) */
    "node-path-by": {
        payload: { nodeId: string };
        result: readonly number[] | undefined;
    };
    /** a group's children ids: the same array as long as they are the same (D5) */
    "group-children-ids-by": {
        payload: { groupId: string };
        result: readonly string[];
    };
    "rule-controls-by": {
        payload: { ruleId: string };
        result: RuleControls<T> | undefined;
    };
    /** every node's validation, by id */
    validation: {
        payload: undefined;
        result: Readonly<Record<string, NodeValidation>>;
    };
    "validation-by": {
        payload: { nodeId: string };
        result: NodeValidation | undefined;
    };
    commands: { payload: undefined; result: readonly CommandSchemas[] };
    combinators: { payload: undefined; result: readonly T["combinator"][] };
}

/** The `is` keys: each one's payload. */
export interface IsMap {
    /** the node or an ancestor is disabled */
    "node-disabled": { nodeId: string };
    /** the node or an ancestor is muted (left out of the formats) */
    "node-muted": { nodeId: string };
    /** every node is valid */
    "query-valid": undefined;
}

/** A model's memoised reads. */
export interface Caches {
    readonly validation: WeakMap<QueryNode, NodeValidation>;
    readonly controls: WeakMap<Rule, RuleControls>;
    readonly byRoot: WeakMap<Group, Record<string, unknown>>;
}

/** A value memoised per root (a whole-query read). */
function perRoot<V>(
    core: ModelCore,
    caches: Caches,
    key: string,
    make: () => V,
): V {
    const { root } = core.store;
    let entry = caches.byRoot.get(root);
    if (!entry) {
        entry = {};
        caches.byRoot.set(root, entry);
    }
    if (!(key in entry)) entry[key] = make();
    return entry[key] as V;
}

/** A rule's controls, the same object while the rule, its lock and its validation are. */
function ruleControls(
    core: ModelCore,
    caches: Caches,
    rule: Rule,
): RuleControls {
    const disabled = isDisabled(core, rule.id);
    const invalid = !validateNode(core, rule, caches.validation).valid;
    const cached = caches.controls.get(rule);
    if (cached?.disabled === disabled && cached.invalid === invalid) {
        return cached;
    }
    const field = core.config.fields.get(rule.field);
    const source = rule.valueSource ?? "value";
    const byField = source === "field";
    const arity = arityOf(core.config, rule.operator);
    const controls: RuleControls = Object.freeze({
        disabled,
        invalid,
        field: { value: rule.field, options: core.config.fieldNames },
        operator: { value: rule.operator, options: field?.operators ?? [] },
        valueSource: {
            value: source,
            options: field?.valueSources ?? [source],
        },
        value: {
            value: rule.value,
            editor: editorOf(
                byField ? "select" : (field?.datatype ?? "text"),
                arity,
            ),
            arity,
            options:
                (byField ? field?.comparableFields : field?.config.values) ??
                [],
        },
    });
    caches.controls.set(rule, controls);
    return controls;
}

/** The `get` keys' readers. */
export function getters(
    core: ModelCore,
    caches: Caches,
    catalogue: readonly CommandDefinition[],
): {
    readonly [K in keyof GetMap]: (
        payload: GetMap[K]["payload"],
    ) => GetMap[K]["result"];
} {
    const { store } = core;
    const node = (id: string) => store.nodes.get(id);
    const commands = catalogue.map(({ name, payloadSchema, resultSchema }) =>
        Object.freeze({ name, payloadSchema, resultSchema }),
    );
    return {
        "query-json": () =>
            perRoot(core, caches, "json", () =>
                Object.freeze({ version: 1 as const, query: store.root }),
            ),
        query: () => store.root,
        "node-by": ({ id }) => node(id),
        "node-parent-by": ({ nodeId }) =>
            node(store.parents.get(nodeId) ?? "") as Group | undefined,
        "node-path-by": ({ nodeId }) => {
            if (!store.nodes.has(nodeId)) return undefined;
            const path: number[] = [];
            for (
                let id = nodeId, parent = store.parents.get(id);
                parent !== undefined;
                id = parent, parent = store.parents.get(id)
            ) {
                path.unshift(
                    (node(parent) as Group).rules.indexOf(
                        node(id) as QueryNode,
                    ),
                );
            }
            return path;
        },
        "group-children-ids-by": ({ groupId }) => {
            const group = node(groupId);
            return group?.type === "group" ? childIdsOf(group) : [];
        },
        "rule-controls-by": ({ ruleId }) => {
            const rule = node(ruleId);
            return rule?.type === "rule"
                ? ruleControls(core, caches, rule)
                : undefined;
        },
        validation: () =>
            perRoot(core, caches, "validation", () => {
                const all: Record<string, NodeValidation> = {};
                for (const [id, each] of store.nodes) {
                    all[id] = validateNode(core, each, caches.validation);
                }
                return Object.freeze(all);
            }),
        "validation-by": ({ nodeId }) => {
            const found = node(nodeId);
            return found && validateNode(core, found, caches.validation);
        },
        commands: () => commands,
        combinators: () => core.config.combinators,
    };
}

/** The `is` keys' readers. */
export function questions(
    core: ModelCore,
    caches: Caches,
): { readonly [K in keyof IsMap]: (payload: IsMap[K]) => boolean } {
    const { store } = core;
    return {
        "node-disabled": ({ nodeId }) => isDisabled(core, nodeId),
        "node-muted": ({ nodeId }) =>
            [nodeId, ...ancestorIds(store, nodeId)].some(
                (id) => store.nodes.get(id)?.muted,
            ),
        "query-valid": () =>
            perRoot(core, caches, "valid", () =>
                [...store.nodes.values()].every(
                    (each) => validateNode(core, each, caches.validation).valid,
                ),
            ),
    };
}
