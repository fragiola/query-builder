// This example's fields and query: the demo's fields (one of each datatype) and a select whose
// options come in groups, each operator list cut to the one-value and the null checks (the
// multi-value operators are `multi-value`'s).
import type { QueryDocumentJson } from "@fragiola/query-builder-angular";
import { type DemoField, FIELDS } from "../_kit/fields";

/** The operators each datatype offers here: the package's names, in the order the select lists them. */
const OPERATORS: Readonly<Record<string, readonly string[]>> = {
    text: ["=", "!=", "contains", "startsWith", "endsWith", "null", "notNull"],
    number: ["=", "!=", "<", "<=", ">", ">=", "null", "notNull"],
    date: ["=", "<", ">", "null", "notNull"],
    boolean: ["=", "null", "notNull"],
    select: ["=", "!=", "null", "notNull"],
};

/** The datatypes' names as this app shows them beside a rule. */
export const DATATYPE_LABELS: Readonly<Record<string, string>> = {
    text: "Text",
    number: "Number",
    date: "Date",
    boolean: "Boolean",
    select: "Select",
};

/** A select whose options come in groups (`values` of `{ label, options }`). */
const COUNTRY: DemoField = {
    name: "country",
    label: "Country",
    datatype: "select",
    values: [
        {
            label: "Europe",
            options: [
                { value: "pt", label: "Portugal" },
                { value: "fr", label: "France" },
            ],
        },
        {
            label: "Americas",
            options: [
                { value: "br", label: "Brazil" },
                { value: "ca", label: "Canada" },
            ],
        },
    ],
};

export const TYPED_FIELDS: readonly DemoField[] = [...FIELDS, COUNTRY].map(
    (field) => ({
        ...field,
        operators: OPERATORS[field.datatype ?? "text"],
    }),
);

/** One rule per datatype. */
export const TYPED_QUERY: QueryDocumentJson = {
    version: 1,
    query: {
        type: "group",
        id: "root",
        combinator: "and",
        rules: [
            {
                type: "rule",
                id: "name",
                field: "firstName",
                operator: "contains",
                value: "an",
            },
            {
                type: "rule",
                id: "age",
                field: "age",
                operator: ">=",
                value: 18,
            },
            {
                type: "rule",
                id: "joined",
                field: "joined",
                operator: ">",
                value: "2024-01-01",
            },
            {
                type: "rule",
                id: "member",
                field: "isMember",
                operator: "=",
                value: true,
            },
            {
                type: "rule",
                id: "plan",
                field: "plan",
                operator: "=",
                value: "pro",
            },
            {
                type: "rule",
                id: "country",
                field: "country",
                operator: "=",
                value: "br",
            },
        ],
    },
};
