// This example's fields and query: the demo's fields, each offering one value (`=`) and its
// datatype's multi-value operators (two bounds, or a list).
import type { QueryDocumentJson } from "@fragiola/query-builder-angular";
import { type DemoField, FIELDS } from "../_kit/fields";

const OPERATORS: Readonly<Record<string, readonly string[]>> = {
    text: ["=", "in", "notIn"],
    number: ["=", "between", "notBetween", "in", "notIn"],
    date: ["=", "between", "notBetween"],
    select: ["=", "in", "notIn"],
};

/** The fields with multi-value operators (booleans have none: left out). */
export const LIST_FIELDS: readonly DemoField[] = FIELDS.filter(
    (field) => field.datatype !== "boolean",
).map((field) => ({
    ...field,
    operators: OPERATORS[field.datatype ?? "text"],
}));

/** A rule of each shape: one value, two bounds, a list of options, a list of words. */
export const LIST_QUERY: QueryDocumentJson = {
    version: 1,
    query: {
        type: "group",
        id: "root",
        combinator: "and",
        rules: [
            {
                type: "rule",
                id: "age",
                field: "age",
                operator: "between",
                value: [18, 65],
            },
            {
                type: "rule",
                id: "plan",
                field: "plan",
                operator: "in",
                value: ["pro", "team"],
            },
            {
                type: "rule",
                id: "name",
                field: "firstName",
                operator: "notIn",
                value: ["Test", "Admin"],
            },
            {
                type: "rule",
                id: "joined",
                field: "joined",
                operator: "=",
                value: "2024-06-01",
            },
        ],
    },
};
