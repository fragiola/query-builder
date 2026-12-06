// JsonLogic (D6): a rule of standard JsonLogic operations only, so any JsonLogic engine runs it:
// `and`/`or` groups, `!` for a negated group or operator, `==`/`!=`/`<`/…, `in` for a text's
// substring and a list's membership, `substr` compared for starts and ends, the three-argument
// `<=` for between, a field as `{ "var": name }`.
import type { Group, QueryDocument } from "../../document/query-types";
import type { JsonValue } from "../../schema/json-schema";
import {
    bounds,
    type FormatOptions,
    listOf,
    type Skipped,
    walk,
} from "../shared/walk";

/** A JsonLogic rule. */
export type JsonLogic = { readonly [operation: string]: JsonValue } | boolean;

/** The options of `formatJsonLogic`. */
export interface FormatJsonLogicOptions extends FormatOptions {
    /** keep a `between`'s numeric bounds as written (default: sorted ascending) */
    readonly preserveOrder?: boolean;
}

/** The JsonLogic rule and the nodes left out. */
export interface FormatJsonLogicResult {
    readonly logic: JsonLogic;
    readonly skipped: Skipped[];
}

const COMPARISONS = ["==", "!=", "<", "<=", ">", ">="];

/** Writes a query as a JsonLogic rule. */
export function formatJsonLogic(
    query: QueryDocument | Group,
    options: FormatJsonLogicOptions = {},
): FormatJsonLogicResult {
    const { result, skipped } = walk<JsonLogic>(
        query,
        options,
        ({ rule, value, other }) => {
            const { operator } = rule;
            const field = { var: rule.field };
            const side = (each: JsonValue | undefined): JsonValue =>
                other === undefined ? (each ?? null) : { var: String(each) };
            const op = operator === "=" ? "==" : operator;
            const not = /^not[A-Z]/.test(operator);
            const base = not
                ? `${operator[3]?.toLowerCase()}${operator.slice(4)}`
                : operator;
            const negate = (logic: JsonLogic | undefined) =>
                logic && not ? { "!": logic } : logic;
            if (COMPARISONS.includes(op)) {
                return Array.isArray(value)
                    ? undefined
                    : { [op]: [field, side(value)] };
            }
            if (base === "null") return { [not ? "!=" : "=="]: [field, null] };
            if (base === "in") {
                const list = other === undefined ? listOf(value) : undefined;
                return negate(list && { in: [field, list] });
            }
            if (base === "between") {
                const pair = bounds(
                    value,
                    options.preserveOrder || other !== undefined,
                );
                return negate(
                    pair && { "<=": [side(pair[0]), field, side(pair[1])] },
                );
            }
            const text =
                typeof value === "string" && other === undefined
                    ? value
                    : undefined;
            switch (base) {
                case "contains":
                    return negate(
                        text === undefined ? undefined : { in: [text, field] },
                    );
                case "startsWith":
                case "endsWith":
                    return negate(
                        text === undefined
                            ? undefined
                            : {
                                  "==": [
                                      {
                                          // an empty ending is every text's, written as
                                          // the empty start: from `-0` the whole text
                                          // would be compared with ""
                                          substr:
                                              base === "startsWith" ||
                                              text === ""
                                                  ? [field, 0, text.length]
                                                  : [field, -text.length],
                                      },
                                      text,
                                  ],
                              },
                    );
                default:
                    return null;
            }
        },
        (group, parts) => {
            const combinator = group.combinator.toLowerCase();
            if (combinator !== "and" && combinator !== "or") return undefined;
            const joined: JsonLogic = { [combinator]: parts };
            return group.not ? { "!": joined } : joined;
        },
    );
    // nothing to write is no condition: `true`
    return { logic: result ?? true, skipped };
}
