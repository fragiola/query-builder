// A document of rules for the formatters' tests, written short: `rule(field, operator, value)`.
import type { FieldConfig, Group, QueryNode, Rule } from "../../src/index";

let next = 0;

/** A rule (its id made up). */
export const rule = (
    field: string,
    operator: string,
    value: Rule["value"],
    extra: Partial<Rule> = {},
): Rule => ({
    type: "rule",
    id: `r${++next}`,
    field,
    operator,
    value,
    ...extra,
});

/** A group (its id made up). */
export const group = (
    combinator: string,
    rules: QueryNode[],
    extra: Partial<Group> = {},
): Group => ({
    type: "group",
    id: `g${++next}`,
    combinator,
    rules,
    ...extra,
});

/** A document of one root group. */
export const doc = (root: Group) => ({ version: 1 as const, query: root });

/** The fields the formatters' tests configure. */
export const FIELDS: readonly FieldConfig[] = [
    { name: "name", datatype: "text" },
    { name: "nickname", datatype: "text" },
    { name: "age", datatype: "number" },
    { name: "height", datatype: "number" },
    { name: "active", datatype: "boolean" },
    { name: "born", datatype: "date" },
    { name: "country", values: [{ value: "pt" }, { value: "br" }] },
];
