// What every formatter shares (D6): one walk over the document, each node visited once (H3). Muted
// nodes are left out with their subtree; a group with nothing to write (no children, or every child
// left out) is no condition and is left out too, negated or not, whatever its combinator, so an
// unfinished group never empties the result (an empty root is the format's match-all); with a fields config, only its fields are written (an
// unknown field is skipped and reported); an operator the formatter has no form for, a value that
// does not fit, a combinator it cannot write: skipped and reported, never thrown. Imports only types
// from the root: a server formats with no model.
import type { FieldConfig } from "../../config/config-types";
import type { Group, QueryDocument, Rule } from "../../document/query-types";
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

/** A rule as a formatter writes it: its field's config (when known) and its value, typed. */
export interface RuleToWrite {
    readonly rule: Rule;
    readonly field: FieldConfig | undefined;
    /** the value, a number for a number field's numeric strings */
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

/** A number field's numeric strings as numbers (each of a list's). */
function typed(value: JsonValue, field: FieldConfig | undefined): JsonValue {
    if (field?.datatype !== "number") return value;
    if (Array.isArray(value)) return value.map((each) => typed(each, field));
    return typeof value === "string" &&
        value.trim() !== "" &&
        Number.isFinite(Number(value))
        ? Number(value)
        : value;
}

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
        const byField = node.valueSource === "field";
        if (
            fields &&
            (!field ||
                (byField &&
                    [node.value]
                        .flat()
                        .some((name) => !fields.has(String(name)))))
        ) {
            return skip(node.id, "unknown-field");
        }
        const written = rule({
            rule: node,
            field,
            value: byField ? node.value : typed(node.value, field),
            other: byField ? String(node.value) : undefined,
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
