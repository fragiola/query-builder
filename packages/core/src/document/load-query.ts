// Loads a document in one walk (H2: each node visited once): every node checked against its own
// shape (the document's schema, its `rules` not followed: the walk does that), its id kept or
// made, a rule's value normalized (`ruleValue`: a joined multi-value string split), a frozen copy
// built and indexed. Problems are issues with their JSON path, never a throw.
import type {
    JsonSchema,
    JsonValue,
    ValidationIssue,
} from "../schema/json-schema";
import { arr } from "../schema/schema-builders";
import { validateSchema } from "../schema/validate-schema";
import type { Store } from "../state/store";
import { freeze } from "../state/store";
import { groupSchema, querySchema, ruleSchema } from "./query-schema";
import type { Group, QueryNode, Rule } from "./query-types";

/** A group's own shape: its rules an array, each checked by the walk. */
const groupShape: JsonSchema = {
    ...groupSchema,
    properties: { ...groupSchema.properties, rules: arr({}) },
};

/** What a load needs besides the document. */
export interface LoadOptions {
    /** the combinators a group may use */
    readonly combinators: readonly string[];
    readonly createId: () => string;
    /** a rule's value as the model keeps it (a joined multi-value string split) */
    readonly ruleValue?: (rule: Rule) => JsonValue;
}

/** A load's result: the store (when there were no issues) and the issues. */
export interface Loaded {
    readonly store: Store;
    readonly issues: readonly ValidationIssue[];
}

/** A deep frozen copy of a JSON value (the app's arrays and objects are never frozen in place). */
export const frozen = <V>(value: V): V =>
    value === null || typeof value !== "object"
        ? value
        : (freeze(
              Array.isArray(value)
                  ? value.map(frozen)
                  : Object.fromEntries(
                        Object.entries(value).map(([key, each]) => [
                            key,
                            frozen(each),
                        ]),
                    ),
          ) as V);

/** Loads a document: the frozen root, its indexes and the issues found. */
export function loadQuery(json: unknown, options: LoadOptions): Loaded {
    const nodes = new Map<string, QueryNode>();
    const parents = new Map<string, string>();
    const issues: ValidationIssue[] = [];
    // a node at `path` (its parent's `rules`, or the document) and `key` (its index there):
    // the path string is built only for an issue
    const visit = (
        value: unknown,
        path: string,
        key: string | number,
        parentId?: string,
    ): QueryNode => {
        const node = value as Record<string, unknown>;
        const isGroup = node?.type === "group";
        const count = issues.length;
        validateSchema(
            value,
            isGroup || parentId === undefined ? groupShape : ruleSchema,
            path,
            issues,
            key,
        );
        if (issues.length > count) return node as unknown as QueryNode;
        const id = (node.id as string | undefined) ?? options.createId();
        const here = () => `${path}/${key}`;
        if (nodes.has(id)) {
            issues.push({
                path: `${here()}/id`,
                message: `duplicate id "${id}"`,
            });
        }
        if (
            isGroup &&
            !options.combinators.includes(node.combinator as string)
        ) {
            issues.push({
                path: `${here()}/combinator`,
                message: `"${node.combinator}" is not a combinator`,
            });
        }
        let copy: QueryNode;
        if (isGroup) {
            const rulesPath = `${here()}/rules`;
            copy = freeze({
                ...node,
                id,
                rules: freeze(
                    (node.rules as unknown[]).map((child, i) =>
                        visit(child, rulesPath, i, id),
                    ),
                ),
            }) as unknown as QueryNode;
        } else {
            copy = freeze({
                ...node,
                id,
                value: frozen(
                    options.ruleValue
                        ? options.ruleValue(node as unknown as Rule)
                        : node.value,
                ),
            }) as unknown as QueryNode;
        }
        nodes.set(id, copy);
        if (parentId !== undefined) parents.set(id, parentId);
        return copy;
    };
    // the document's own shape, its query an object the walk checks
    const top = validateSchema(json, {
        ...querySchema,
        properties: { ...querySchema.properties, query: { type: "object" } },
    });
    issues.push(...top);
    const root =
        top.length === 0
            ? visit((json as { query: unknown }).query, "", "query")
            : undefined;
    return {
        store: { root: root as Group, nodes, parents },
        issues,
    };
}
