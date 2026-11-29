// This example's fields and query: orders, whose fields may be compared with each other. A field
// with `valueSources: ["value", "field"]` lets a rule pick where its value comes from;
// `comparableFields` lists the fields it may name (by default, every field of its datatype).
import type { QueryDocumentJson } from "@fragiola/query-builder-angular";
import type { DemoField } from "../_kit/fields";

const BOTH = ["value", "field"] as const;

export const ORDER_FIELDS: readonly DemoField[] = [
    {
        name: "price",
        label: "Price",
        datatype: "number",
        operators: ["=", "!=", "<", "<=", ">", ">="],
        valueSources: BOTH,
        comparableFields: ["listPrice", "cost"],
    },
    {
        name: "listPrice",
        label: "List price",
        datatype: "number",
        operators: ["=", "!=", "<", "<=", ">", ">="],
        valueSources: BOTH,
        comparableFields: ["price"],
    },
    {
        name: "cost",
        label: "Cost",
        datatype: "number",
        operators: ["=", "!=", "<", "<=", ">", ">="],
        valueSources: BOTH,
        comparableFields: ["price", "listPrice"],
    },
    {
        name: "ordered",
        label: "Ordered on",
        datatype: "date",
        operators: ["=", "<", ">"],
        valueSources: BOTH,
    },
    {
        name: "shipped",
        label: "Shipped on",
        datatype: "date",
        operators: ["=", "<", ">"],
        valueSources: BOTH,
    },
    {
        name: "billingCity",
        label: "Billing city",
        datatype: "text",
        operators: ["=", "!="],
        valueSources: BOTH,
    },
    {
        name: "shippingCity",
        label: "Shipping city",
        datatype: "text",
        operators: ["=", "!="],
        valueSources: BOTH,
    },
    // a field compared with values only: no source control
    {
        name: "status",
        label: "Status",
        datatype: "select",
        values: [
            { value: "open", label: "Open" },
            { value: "paid", label: "Paid" },
            { value: "shipped", label: "Shipped" },
        ],
    },
];

/** Orders sold under their list price and shipped elsewhere than billed. */
export const ORDER_QUERY: QueryDocumentJson = {
    version: 1,
    query: {
        type: "group",
        id: "root",
        combinator: "and",
        rules: [
            {
                type: "rule",
                id: "discounted",
                field: "price",
                operator: "<",
                valueSource: "field",
                value: "listPrice",
            },
            {
                type: "rule",
                id: "elsewhere",
                field: "shippingCity",
                operator: "!=",
                valueSource: "field",
                value: "billingCity",
            },
            {
                type: "rule",
                id: "big",
                field: "cost",
                operator: ">",
                value: 100,
            },
            {
                type: "rule",
                id: "paid",
                field: "status",
                operator: "=",
                value: "paid",
            },
        ],
    },
};
