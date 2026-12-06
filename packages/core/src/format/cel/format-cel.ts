// CEL (D6), the Common Expression Language: `&&` and `||` groups (a nested group always in
// parentheses, so precedence never depends on CEL's), `!( … )` for a negated group, comparisons,
// `contains`/`startsWith`/`endsWith` calls, `in` lists, and strings in double quotes with CEL's
// escapes. A field name must be a CEL identifier (dotted selections allowed); another is skipped.
import type { Group, QueryDocument } from "../../document/query-types";
import type { JsonValue } from "../../schema/json-schema";
import {
    bounds,
    type FormatOptions,
    listOf,
    type Skipped,
    walk,
} from "../shared/walk";

/** The options of `formatCel`. */
export interface FormatCelOptions extends FormatOptions {
    /** keep a `between`'s numeric bounds as written (default: sorted ascending) */
    readonly preserveOrder?: boolean;
}

/** The CEL expression and the nodes left out. */
export interface FormatCelResult {
    readonly cel: string;
    readonly skipped: Skipped[];
}

const COMPARISONS = ["==", "!=", "<", "<=", ">", ">="];

/** CEL's escapes in a double-quoted string. */
const ESCAPES: Readonly<Record<string, string>> = {
    "\\": "\\\\",
    '"': '\\"',
    "\n": "\\n",
    "\r": "\\r",
    "\t": "\\t",
};

/** A value as a CEL literal, or undefined when it has none. */
function literal(value: JsonValue): string | undefined {
    if (typeof value === "string") {
        return `"${value.replace(/[\\"\n\r\t]/g, (char) => ESCAPES[char] ?? char)}"`;
    }
    if (typeof value === "number")
        return Number.isFinite(value) ? String(value) : undefined;
    return value === null || typeof value === "boolean"
        ? String(value)
        : undefined;
}

const IDENTIFIER = /^[A-Za-z_]\w*(\.[A-Za-z_]\w*)*$/;

/** Writes a query as a CEL expression. */
export function formatCel(
    query: QueryDocument | Group,
    options: FormatCelOptions = {},
): FormatCelResult {
    const { result, skipped } = walk<{ cel: string; compound?: boolean }>(
        query,
        options,
        ({ rule, value, other }) => {
            const { field, operator } = rule;
            if (
                !IDENTIFIER.test(field) ||
                (other !== undefined &&
                    // each name of a field source (two for a between), never the joined pair
                    [value]
                        .flat()
                        .some((name) => !IDENTIFIER.test(String(name))))
            ) {
                return undefined;
            }
            const side = (each: JsonValue | undefined) =>
                other === undefined ? literal(each ?? null) : String(each);
            const op = operator === "=" ? "==" : operator;
            const not = /^not[A-Z]/.test(operator);
            const base = not
                ? `${operator[3]?.toLowerCase()}${operator.slice(4)}`
                : operator;
            let cel: string | undefined;
            if (COMPARISONS.includes(op)) {
                const right = Array.isArray(value) ? undefined : side(value);
                cel = right && `${field} ${op} ${right}`;
            } else if (base === "null") {
                cel = `${field} ${not ? "!=" : "=="} null`;
            } else if (base === "in") {
                const list =
                    other === undefined
                        ? listOf(value)?.map(literal)
                        : undefined;
                cel =
                    list && !list.includes(undefined)
                        ? `${field} in [${list.join(", ")}]`
                        : undefined;
            } else if (base === "between") {
                const pair = bounds(
                    value,
                    options.preserveOrder || other !== undefined,
                )?.map(side);
                return pair?.[0] && pair[1]
                    ? {
                          cel: not
                              ? `${field} < ${pair[0]} || ${field} > ${pair[1]}`
                              : `${field} >= ${pair[0]} && ${field} <= ${pair[1]}`,
                          compound: true,
                      }
                    : undefined;
            } else if (/^(contains|startsWith|endsWith)$/.test(base)) {
                const text =
                    typeof value === "string" ? side(value) : undefined;
                cel = text && `${field}.${base}(${text})`;
            } else {
                return null;
            }
            return cel === undefined
                ? undefined
                : { cel: not && base !== "null" ? `!(${cel})` : cel };
        },
        (group, parts) => {
            const combinator = group.combinator.toLowerCase();
            if (combinator !== "and" && combinator !== "or") return undefined;
            const text = parts
                .map((part) =>
                    part.compound && parts.length > 1
                        ? `(${part.cel})`
                        : part.cel,
                )
                .join(combinator === "and" ? " && " : " || ");
            return group.not
                ? { cel: `!(${text})` }
                : {
                      cel: text,
                      compound: parts.length > 1 || parts[0]?.compound,
                  };
        },
    );
    // nothing to write is no condition: `true`
    return { cel: result?.cel ?? "true", skipped };
}
