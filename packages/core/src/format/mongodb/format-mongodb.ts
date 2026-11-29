// MongoDB (D6): a query document for `find` from the query: `$and` and `$or` groups, a negated group
// as `$nor` (MongoDB's `$not` takes one field's operators, never a whole condition), comparisons
// as `$eq`/`$ne`/…, text matches as anchored or plain regexes with the value escaped, a `field`
// value source as `$expr`.
import type { Group, QueryDocument } from "../../document/query-types";
import type { JsonValue } from "../../schema/json-schema";
import {
    bounds,
    type FormatOptions,
    listOf,
    type Skipped,
    walk,
} from "../shared/walk";

/** A MongoDB query document. */
export type MongoQuery = { readonly [key: string]: JsonValue };

/** The options of `formatMongoDb`. */
export interface FormatMongoDbOptions extends FormatOptions {
    /** keep a `between`'s numeric bounds as written (default: sorted ascending) */
    readonly preserveOrder?: boolean;
}

/** The query document and the nodes left out. */
export interface FormatMongoDbResult {
    readonly query: MongoQuery;
    readonly skipped: Skipped[];
}

const OPERATORS: Readonly<Record<string, string>> = Object.assign(
    Object.create(null),
    {
        "=": "$eq",
        "!=": "$ne",
        "<": "$lt",
        "<=": "$lte",
        ">": "$gt",
        ">=": "$gte",
        in: "$in",
        notIn: "$nin",
    },
);

/** A text operator's regex anchors: the escaped value, anchored for starts and ends. */
const PATTERNS: Readonly<Record<string, readonly [string, string]>> =
    Object.assign(Object.create(null), {
        contains: ["", ""],
        startsWith: ["^", ""],
        endsWith: ["", "$"],
    });

/** Every character a regex reads as syntax. */
const REGEX_SYNTAX = /[\\^$.*+?()[\]{}|/]/g;

/** Writes a query as a MongoDB query document. */
export function formatMongoDb(
    query: QueryDocument | Group,
    options: FormatMongoDbOptions = {},
): FormatMongoDbResult {
    const { result, skipped } = walk<MongoQuery>(
        query,
        options,
        ({ rule, value, other }): MongoQuery | null | undefined => {
            const { field, operator } = rule;
            const mongo = OPERATORS[operator];
            const not = !mongo && /^not[A-Z]/.test(operator);
            const base = not
                ? `${operator[3]?.toLowerCase()}${operator.slice(4)}`
                : operator;
            const pattern = PATTERNS[base];
            if (other !== undefined) {
                return mongo && !Array.isArray(value)
                    ? { $expr: { [mongo]: [`$${field}`, `$${other}`] } }
                    : undefined;
            }
            if (mongo) {
                const operand = /in$/i.test(operator)
                    ? listOf(value)
                    : Array.isArray(value)
                      ? undefined
                      : value;
                return operand === undefined
                    ? undefined
                    : { [field]: { [mongo]: operand } };
            }
            if (pattern) {
                if (typeof value !== "string") return undefined;
                const regex = {
                    $regex: `${pattern[0]}${value.replace(REGEX_SYNTAX, "\\$&")}${pattern[1]}`,
                };
                return { [field]: not ? { $not: regex } : regex };
            }
            if (base === "between") {
                const pair = bounds(value, options.preserveOrder);
                if (!pair) return undefined;
                const [low = null, high = null] = pair;
                return not
                    ? {
                          $or: [
                              { [field]: { $lt: low } },
                              { [field]: { $gt: high } },
                          ],
                      }
                    : { [field]: { $gte: low, $lte: high } };
            }
            if (base === "null") return { [field]: not ? { $ne: null } : null };
            return null;
        },
        (group, parts) => {
            const combinator = group.combinator.toLowerCase();
            if (combinator !== "and" && combinator !== "or") return undefined;
            const joined: MongoQuery = parts.length
                ? { [`$${combinator}`]: parts }
                : combinator === "and"
                  ? {}
                  : { $nor: [{}] };
            return group.not ? { $nor: [joined] } : joined;
        },
    );
    return { query: result ?? {}, skipped };
}
