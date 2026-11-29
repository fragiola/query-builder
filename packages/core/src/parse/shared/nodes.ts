// What every parser shares (D6): the nodes it builds (no ids: the model makes them at load) and its
// result, a document or the issues that stopped it. A match-all (SQL `1 = 1`, MongoDB `{}`,
// JsonLogic `true`) is an empty group, no condition: the whole query at the root, left out inside a
// group, as the formatters leave an empty group out. A constant false (its negation) has no
// document form: an issue. Imports only types from the root.
import type {
    QueryDocumentJson,
    QueryNodeJson,
    ValueSource,
} from "../../document/query-types";
import type { JsonValue } from "../../schema/json-schema";

/** A node as a parser builds it. */
export type ParsedNode = QueryNodeJson;

/** A group as a parser builds it. */
export type ParsedGroup = Extract<QueryNodeJson, { type: "group" }>;

/** Why an input could not be parsed, and where (a character offset, or a JSON path). */
export interface ParseIssue {
    readonly message: string;
    readonly at: number | string;
}

/** A parser's result: the document (null when an issue stopped it) and the issues. */
export interface ParseResult {
    readonly query: QueryDocumentJson | null;
    readonly issues: ParseIssue[];
}

/** A rule. */
export const ruleOf = (
    field: string,
    operator: string,
    value: JsonValue,
    valueSource?: ValueSource,
): ParsedNode => ({
    type: "rule",
    field,
    operator,
    value,
    ...(valueSource === "field" && { valueSource }),
});

/** Whether a node is no condition: a group with no rules (a match-all). */
export const isEmpty = (node: ParsedNode) =>
    node.type === "group" && node.rules.length === 0;

/** A group, `not` written only when true; a child that is no condition is left out. */
export const groupOf = (
    combinator: string,
    rules: ParsedNode[],
    not?: boolean,
): ParsedGroup => ({
    type: "group",
    combinator,
    ...(not && { not }),
    rules: rules.filter((rule) => !isEmpty(rule)),
});

/** The issue of a constant false (a negated match-all): no document holds one. */
export const CONSTANT_FALSE = "a constant false has no query form";

/** The operators that negate each other, in pairs. */
const OPPOSITES =
    "= != null notNull in notIn between notBetween contains notContains startsWith notStartsWith endsWith notEndsWith".split(
        " ",
    );

/**
 * A negated node: a group's `not` flipped; a rule with an opposite operator takes it (`in` is
 * `notIn`, `=` is `!=`); another rule goes in a negated group of its own. A negated match-all is a
 * constant false: an issue `where` the negation is.
 */
export function negated(node: ParsedNode, where: number | string): ParsedNode {
    if (isEmpty(node)) throw new ParseStop(CONSTANT_FALSE, where);
    if (node.type === "group")
        return groupOf(node.combinator, [...node.rules], !node.not);
    const at = OPPOSITES.indexOf(node.operator);
    return at < 0
        ? groupOf("and", [node], true)
        : { ...node, operator: OPPOSITES[at ^ 1] as string };
}

/** The document of a parsed root (a lone rule in a group of its own). */
export const documentOf = (node: ParsedNode): QueryDocumentJson => ({
    version: 1,
    query: node.type === "group" ? node : groupOf("and", [node]),
});

/** A parse stopped by an issue: thrown inside a parser, caught at its entry. */
export class ParseStop extends Error {
    constructor(
        message: string,
        readonly at: number | string,
    ) {
        super(message);
    }
}

/** Runs a parse: its document, or the issue that stopped it (a parser never throws to its caller). */
export function parsing(parse: () => ParsedNode): ParseResult {
    try {
        return { query: documentOf(parse()), issues: [] };
    } catch (error) {
        // nesting deeper than the stack: an issue too (`at` the start), never a throw
        if (error instanceof RangeError) {
            return {
                query: null,
                issues: [{ message: "nested too deeply", at: 0 }],
            };
        }
        if (!(error instanceof ParseStop)) throw error;
        return {
            query: null,
            issues: [{ message: error.message, at: error.at }],
        };
    }
}
