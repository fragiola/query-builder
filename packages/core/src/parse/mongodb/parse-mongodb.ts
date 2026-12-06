// MongoDB (D6): a query document into a document. `$and`, `$or` and `$nor` (a negated `$or`) at any
// level; a field's value (`=`), `null`, or its operators (`$eq`, `$ne`, `$lt`, `$lte`, `$gt`,
// `$gte`, `$in`, `$nin`, `$regex` plain or anchored, `$not` of a regex; `$gte` with `$lte` is a
// between); `$expr` comparing two fields; several keys are joined by `and`. `{}`, the match-all, is
// no condition (the empty query at the root, left out inside a group); a `$nor` of it is a
// constant false, an issue. Anything else is an issue with its JSON path, never a throw.
import type { JsonValue } from "../../schema/json-schema";
import {
    CONSTANT_FALSE,
    groupOf,
    isEmpty,
    negated,
    type ParsedNode,
    type ParseResult,
    ParseStop,
    parsing,
    ruleOf,
} from "../shared/nodes";

const OPERATORS: Readonly<Record<string, string>> = Object.assign(
    Object.create(null),
    {
        $eq: "=",
        $ne: "!=",
        $lt: "<",
        $lte: "<=",
        $gt: ">",
        $gte: ">=",
        $in: "in",
        $nin: "notIn",
    },
);

type Json = { readonly [key: string]: JsonValue };

const isObject = (value: unknown): value is Json =>
    typeof value === "object" && value !== null && !Array.isArray(value);

/** A regex's text operator: anchored at the start, the end, or neither; its value unescaped. */
function regexRule(
    field: string,
    regex: JsonValue,
    not: boolean,
    path: string,
): ParsedNode {
    const source = typeof regex === "string" ? regex : "";
    const match = /^(\^?)((?:[^\\^$.*+?()[\]{}|/]|\\[^\w\s])*)(\$?)$/.exec(
        source,
    );
    if (!match || (match[1] && match[3])) {
        throw new ParseStop(
            "a regex beyond a plain, starting or ending text is not supported",
            path,
        );
    }
    const base = match[1] ? "startsWith" : match[3] ? "endsWith" : "contains";
    return ruleOf(
        field,
        not ? `not${base[0]?.toUpperCase()}${base.slice(1)}` : base,
        (match[2] ?? "").replace(/\\(.)/g, "$1"),
    );
}

/** Parses a MongoDB query document into a document. */
export function parseMongoDb(query: unknown): ParseResult {
    const condition = (value: unknown, path: string): ParsedNode => {
        if (!isObject(value)) throw new ParseStop("expected an object", path);
        const parts: ParsedNode[] = [];
        for (const [key, each] of Object.entries(value)) {
            const at = `${path}/${key}`;
            if (key === "$and" || key === "$or" || key === "$nor") {
                if (!Array.isArray(each))
                    throw new ParseStop("expected an array", at);
                const rules = each.map((item, i) => {
                    const rule = condition(item, `${at}/${i}`);
                    // `$nor` of a match-all matches nothing
                    if (key === "$nor" && isEmpty(rule))
                        throw new ParseStop(CONSTANT_FALSE, `${at}/${i}`);
                    return rule;
                });
                // `$nor` of one condition is that condition negated
                parts.push(
                    key !== "$nor"
                        ? groupOf(key.slice(1), rules)
                        : rules.length === 1
                          ? negated(rules[0] as ParsedNode, at)
                          : groupOf("or", rules, true),
                );
            } else if (key === "$expr") {
                const [name = "", pair] = isObject(each)
                    ? (Object.entries(each)[0] ?? [])
                    : [];
                const operator = OPERATORS[name];
                const [left, right] = Array.isArray(pair) ? pair : [];
                // two field paths: `$name`
                if (
                    !operator ||
                    typeof left !== "string" ||
                    typeof right !== "string" ||
                    !/^\$[^$]/.test(left) ||
                    !/^\$[^$]/.test(right)
                ) {
                    throw new ParseStop(
                        "expected a comparison of two fields",
                        at,
                    );
                }
                parts.push(
                    ruleOf(left.slice(1), operator, right.slice(1), "field"),
                );
            } else if (key.startsWith("$")) {
                throw new ParseStop(`"${key}" is not supported`, at);
            } else if (!isObject(each)) {
                parts.push(ruleOf(key, each === null ? "null" : "=", each));
            } else {
                const { $gte, $lte, ...rest } = each;
                const operators: [string, JsonValue][] =
                    $gte !== undefined && $lte !== undefined
                        ? [["between", [$gte, $lte]], ...Object.entries(rest)]
                        : Object.entries(each);
                // a field compared with an empty document says nothing this parser reads
                if (operators.length === 0)
                    throw new ParseStop("expected an operator", at);
                for (const [name, operand] of operators) {
                    const operator =
                        name === "between" ? name : OPERATORS[name];
                    if (name === "$ne" && operand === null)
                        parts.push(ruleOf(key, "notNull", null));
                    else if (operator)
                        parts.push(ruleOf(key, operator, operand));
                    else if (name === "$regex")
                        parts.push(
                            regexRule(key, operand, false, `${at}/${name}`),
                        );
                    else if (
                        name === "$not" &&
                        isObject(operand) &&
                        "$regex" in operand
                    ) {
                        parts.push(
                            regexRule(
                                key,
                                operand.$regex ?? "",
                                true,
                                `${at}/${name}`,
                            ),
                        );
                    } else
                        throw new ParseStop(
                            `"${name}" is not supported`,
                            `${at}/${name}`,
                        );
                }
            }
        }
        // one key a node, several joined by and; an empty document matches everything
        const joined = groupOf("and", parts);
        return joined.rules.length === 1
            ? (joined.rules[0] as ParsedNode)
            : joined;
    };
    return parsing(() => condition(query, ""));
}
