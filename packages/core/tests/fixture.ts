// The tests' shared setup: a configuration of every datatype, small documents, and generated large
// queries for the hot paths.
import type {
    FieldConfig,
    QueryBuilderOptions,
    QueryDocumentJson,
    QueryNodeJson,
} from "../src/index";
import { createQueryBuilderModel } from "../src/index";

/** A field of each datatype, a select with option groups (the first one empty). */
export const FIELDS: readonly FieldConfig[] = [
    { name: "firstName", datatype: "text", label: "First name" },
    { name: "lastName", datatype: "text" },
    { name: "age", datatype: "number", valueSources: ["value", "field"] },
    { name: "height", datatype: "number" },
    { name: "isMember", datatype: "boolean" },
    { name: "birthday", datatype: "date" },
    {
        name: "country",
        values: [
            { label: "None yet", options: [] },
            { label: "Europe", options: [{ value: "pt" }, { value: "fr" }] },
            { value: "br" },
        ],
    },
];

/** The default options: the fields, ids from a counter. */
export function options(
    extra: Partial<QueryBuilderOptions> = {},
): QueryBuilderOptions {
    let next = 0;
    return { fields: FIELDS, createId: () => `id${++next}`, ...extra };
}

/** A small document: a root with two rules and a group of one. */
export const SMALL: QueryDocumentJson = {
    version: 1,
    query: {
        type: "group",
        id: "root",
        combinator: "and",
        rules: [
            {
                type: "rule",
                id: "r1",
                field: "firstName",
                operator: "=",
                value: "Ada",
            },
            { type: "rule", id: "r2", field: "age", operator: ">", value: 30 },
            {
                type: "group",
                id: "g1",
                combinator: "or",
                rules: [
                    {
                        type: "rule",
                        id: "r3",
                        field: "country",
                        operator: "in",
                        value: ["pt", "br"],
                    },
                ],
            },
        ],
    },
};

/** A model of `SMALL` (or of another document). */
export const modelOf = (
    json: QueryDocumentJson = SMALL,
    extra: Partial<QueryBuilderOptions> = {},
) => createQueryBuilderModel(json, options(extra));

/**
 * A query of `rules` rules nested `depth` groups deep: each level holds its share of the rules and
 * one group of the next level, so the deepest rule sits under `depth` groups. Rule ids are `r<n>`,
 * group ids `g<level>`.
 */
export function bigQuery(rules: number, depth: number): QueryDocumentJson {
    const perLevel = Math.ceil(rules / depth);
    let made = 0;
    const level = (n: number): QueryNodeJson & { type: "group" } => {
        const children: QueryNodeJson[] = [];
        for (let i = 0; i < perLevel && made < rules; i++) {
            made++;
            children.push({
                type: "rule",
                id: `r${made}`,
                field: made % 2 ? "firstName" : "age",
                operator: made % 2 ? "contains" : "between",
                value: made % 2 ? `name ${made}` : [made, made + 10],
            });
        }
        if (n < depth) children.push(level(n + 1));
        return {
            type: "group",
            id: `g${n}`,
            combinator: n % 2 ? "and" : "or",
            rules: children,
        };
    };
    return { version: 1, query: level(1) };
}

/** The id of the deepest rule of `bigQuery(rules, depth)`. */
export const deepestRule = (rules: number) => `r${rules}`;
