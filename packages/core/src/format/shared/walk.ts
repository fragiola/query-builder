// What every formatter shares (D6): one walk over the document, each node visited once (H3). Muted
// nodes are left out with their subtree; a group with nothing to write (no children, or every child
// left out) is no condition and is left out too, negated or not, whatever its combinator, so an
// unfinished group never empties the result (an empty root is the format's match-all); with a
// fields config, only its fields are written (an unknown field is skipped and reported); an
// operator the formatter has no form for, a value that does not fit, a combinator it cannot write:
// skipped and reported, never thrown. A joined multi-value string (`between` "1,5") is read as its
// list, as the model reads it. Imports no model code from the root (only types, and the pure
// `split-values`): a server formats with no model.
import type { FieldConfig } from "../../config/config-types";
import type { Group, QueryDocument, Rule } from "../../document/query-types";
import {
    builtInArity,
    splitValues,
    typedValue,
} from "../../document/split-values";
import type { JsonValue } from "../../schema/json-schema";

/** Why a node was left out of a format. */
export type SkipReason =
    | "unknown-field"
    | "unknown-operator"
    | "invalid-value"
    | "unknown-combinator";

/** A node left out of a format, and why. */
export interface Skipped {
    readonly nodeId: string;
    readonly reason: SkipReason;
}

/** What every formatter takes. */
export interface FormatOptions {
    /** the fields: only these are written, and their datatypes type the values */
    readonly fields?: readonly FieldConfig[];
}

/** A rule as a formatter writes it: its field's config (when known) and its value, typed and split. */
export interface RuleToWrite {
    readonly rule: Rule;
    readonly field: FieldConfig | undefined;
    /** the value, a joined multi-value string split, a number for a number field's numeric strings */
    readonly value: JsonValue;
    /** the other field's name, for a `field` value source */
    readonly other: string | undefined;
}

/**
 * The value of a two-bound or list operator, if it has the right shape: `length` items, or a list
 * of at least one (an empty `in` list is an unfinished rule, left out as `invalid-value`).
 */
export const listOf = (value: JsonValue, length?: number) =>
    Array.isArray(value) &&
    (length === undefined ? value.length > 0 : value.length === length)
        ? (value as readonly JsonValue[])
        : undefined;

/**
 * Two bounds in order: numbers sorted ascending (a `between` written backwards is the range the
 * user meant), unless `preserveOrder`.
 */
export function bounds(
    value: JsonValue,
    preserveOrder?: boolean,
): readonly JsonValue[] | undefined {
    const pair = listOf(value, 2);
    if (!pair) return undefined;
    const [low, high] = pair;
    return !preserveOrder &&
        typeof low === "number" &&
        typeof high === "number" &&
        low > high
        ? [high, low]
        : pair;
}

/**
 * Walks a query: `rule` writes a rule (`null`: the formatter has no form for its operator,
 * skipped as `unknown-operator`; `undefined`: its value does not fit, `invalid-value`); `group`
 * joins a group's written children, at least one (`undefined`: its combinator cannot be written).
 * A group with no written child is left out (`result` undefined at the root: the match-all).
 */
export function walk<T>(
    query: QueryDocument | Group,
    options: FormatOptions,
    rule: (rule: RuleToWrite) => T | null | undefined,
    group: (group: Group, parts: T[]) => T | undefined,
): { readonly result: T | undefined; readonly skipped: Skipped[] } {
    const skipped: Skipped[] = [];
    const fields =
        options.fields &&
        new Map(options.fields.map((field) => [field.name, field]));
    const skip = (nodeId: string, reason: SkipReason) => {
        skipped.push({ nodeId, reason });
        return undefined;
    };
    const visit = (node: Rule | Group): T | undefined => {
        if (node.muted) return undefined;
        if (node.type === "group") {
            const parts = node.rules
                .map(visit)
                .filter((part): part is T => part !== undefined);
            if (parts.length === 0) return undefined;
            return group(node, parts) ?? skip(node.id, "unknown-combinator");
        }
        const field = fields?.get(node.field);
        const arity = builtInArity(node.operator);
        // a null check reads no value: a `field` source left by an earlier operator names no field
        const byField = node.valueSource === "field" && arity !== 0;
        const value = splitValues(node.value, arity);
        if (
            fields &&
            (!field ||
                (byField &&
                    [value].flat().some((name) => !fields.has(String(name)))))
        ) {
            return skip(node.id, "unknown-field");
        }
        const written = rule({
            rule: node,
            field,
            value: byField ? value : typedValue(value, field?.datatype),
            other: byField ? String(value) : undefined,
        });
        return (
            written ??
            skip(
                node.id,
                written === null ? "unknown-operator" : "invalid-value",
            )
        );
    };
    const root = "query" in query ? query.query : query;
    return { result: visit(root), skipped };
}
