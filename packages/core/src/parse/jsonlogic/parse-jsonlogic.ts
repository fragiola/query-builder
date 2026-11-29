// JsonLogic (D6): a rule into a document, the forms `formatJsonLogic` writes and their plain
// variants: `and`/`or`, `!` (and `!!` read as no negation), comparisons of a `var` with a value or
// another `var` (either side), `in` (a text's substring, or a list's membership), `substr`
// comparisons for starts and ends, the three-argument `<` and `<=` for between, `true` as no
// condition (the empty query at the root, left out inside a group); `false`, a constant false, is
// an issue. Anything else is an issue with its JSON path, never a throw.
import type { JsonValue } from "../../schema/json-schema";
import {
    CONSTANT_FALSE,
    groupOf,
    negated,
    type ParsedNode,
    type ParseResult,
    ParseStop,
    parsing,
    ruleOf,
} from "../shared/nodes";

const COMPARISONS: Readonly<Record<string, string>> = Object.assign(
    Object.create(null),
    {
        "==": "=",
        "===": "=",
        "!=": "!=",
        "!==": "!=",
        "<": "<",
        "<=": "<=",
        ">": ">",
        ">=": ">=",
    },
);

/** The flipped comparison, for a value on the left (`5 < x` is `x > 5`). */
const FLIPPED: Readonly<Record<string, string>> = Object.assign(
    Object.create(null),
    {
        "<": ">",
        "<=": ">=",
        ">": "<",
        ">=": "<=",
    },
);

type Json = { readonly [key: string]: JsonValue };

/** A `{ "var": name }`'s name, or undefined. */
const varOf = (value: JsonValue | undefined): string | undefined => {
    const name = (value as Json | null)?.var;
    return typeof value === "object" &&
        !Array.isArray(value) &&
        typeof name === "string"
        ? name
        : undefined;
};

/** Parses a JsonLogic rule into a document. */
export function parseJsonLogic(logic: unknown): ParseResult {
    const node = (value: unknown, path: string): ParsedNode => {
        if (value === true) return groupOf("and", []);
        if (value === false) throw new ParseStop(CONSTANT_FALSE, path);
        const entries =
            typeof value === "object" && value && !Array.isArray(value)
                ? Object.entries(value)
                : [];
        const [operation = "", raw] =
            entries.length === 1 ? (entries[0] as [string, JsonValue]) : [];
        const at = `${path}/${operation}`;
        const args = Array.isArray(raw) ? raw : [raw];
        const fail = (): never => {
            throw new ParseStop(
                operation
                    ? `"${operation}" in this form is not supported`
                    : "expected one operation",
                operation ? at : path,
            );
        };
        if (operation === "and" || operation === "or") {
            return groupOf(
                operation,
                args.map((each, i) => node(each, `${at}/${i}`)),
            );
        }
        if (operation === "!") return negated(node(args[0], `${at}/0`), at);
        if (operation === "!!") return node(args[0], `${at}/0`);
        const [first, second, third] = args;
        const left = varOf(first);
        const right = varOf(second);
        // a comparison takes two arguments (a third is the between form, read above)
        const comparison =
            third === undefined ? COMPARISONS[operation] : undefined;
        // the three-argument <= is an inclusive between: two values, or two fields
        if (third !== undefined && operation === "<=" && right !== undefined) {
            const low = varOf(first);
            const high = varOf(third);
            if ((low === undefined) !== (high === undefined)) return fail();
            return low === undefined
                ? ruleOf(right, "between", [first ?? null, third])
                : ruleOf(right, "between", [low, high as string], "field");
        }
        if (comparison && left !== undefined) {
            if (
                second === null &&
                (comparison === "=" || comparison === "!=")
            ) {
                return ruleOf(
                    left,
                    comparison === "=" ? "null" : "notNull",
                    null,
                );
            }
            return right === undefined
                ? ruleOf(left, comparison, second ?? null)
                : ruleOf(left, comparison, right, "field");
        }
        if (comparison && right !== undefined && left === undefined) {
            return ruleOf(
                right,
                FLIPPED[comparison] ?? comparison,
                first ?? null,
            );
        }
        if (operation === "in") {
            if (left !== undefined && Array.isArray(second))
                return ruleOf(left, "in", second);
            if (typeof first === "string" && right !== undefined)
                return ruleOf(right, "contains", first);
        }
        // { "==": [{ "substr": [{ "var": f }, 0, n] }, text] } and its ending form
        const substr = (first as Json | null)?.substr;
        if (
            comparison === "=" &&
            Array.isArray(substr) &&
            typeof second === "string"
        ) {
            const name = varOf(substr[0]);
            const [, from, length] = substr;
            if (name !== undefined && from === 0 && length === second.length)
                return ruleOf(name, "startsWith", second);
            if (
                name !== undefined &&
                from === -second.length &&
                length === undefined
            )
                return ruleOf(name, "endsWith", second);
        }
        return fail();
    };
    return parsing(() => node(logic, ""));
}
