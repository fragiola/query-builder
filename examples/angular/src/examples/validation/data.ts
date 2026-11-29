// This example's fields, validators and query. A validator returns data (`{ valid, reasons }`):
// the reasons are the app's codes, which `REASON_LABELS` puts in words, beside the core's own
// (`unknown-field`, `invalid-value`, …). Nothing is refused: an invalid rule is still in the query.
import type {
    JsonValue,
    QueryDocumentJson,
    QueryNode,
    Rule,
    ValidationOutcome,
} from "@fragiola/query-builder-angular";
import { type DemoField, FIELDS } from "../_kit/fields";

/** Every value of a rule: one, two bounds or a list (none for a null check). */
const valuesOf = (rule: Rule): JsonValue[] =>
    rule.value === null
        ? []
        : Array.isArray(rule.value)
          ? [...rule.value]
          : [rule.value];

/** A text value must not be blank. */
function required(rule: Rule): ValidationOutcome {
    return valuesOf(rule).every(
        (value) => typeof value === "string" && value.trim() !== "",
    )
        ? true
        : { valid: false, reasons: ["required"] };
}

/** An age is a whole number from 0 to 130. */
function age(rule: Rule): ValidationOutcome {
    const values = valuesOf(rule);
    if (values.some((value) => value === "")) {
        return { valid: false, reasons: ["required"] };
    }
    return values.every(
        (value) =>
            typeof value === "number" &&
            Number.isInteger(value) &&
            value >= 0 &&
            value <= 130,
    )
        ? true
        : { valid: false, reasons: ["age-range"] };
}

const VALIDATORS: Readonly<Record<string, (rule: Rule) => ValidationOutcome>> =
    { firstName: required, lastName: required, age };

/** The demo's fields, with one value each (or none) and a validator on the names and the age. */
export const CHECKED_FIELDS: readonly DemoField[] = FIELDS.map((field) => ({
    ...field,
    operators:
        field.datatype === "text"
            ? ["=", "!=", "contains", "startsWith", "null", "notNull"]
            : field.datatype === "number"
              ? ["=", "!=", "<", ">", ">=", "null", "notNull"]
              : ["=", "!=", "null", "notNull"],
    validator: VALIDATORS[field.name],
}));

/** The query validator: every node passes through it (here, a group must not be empty). */
export function validateQuery(node: QueryNode): ValidationOutcome {
    return node.type === "group" && node.rules.length === 0
        ? { valid: false, reasons: ["empty-group"] }
        : true;
}

/** The reasons in words: the app's codes and the core's. */
export const REASON_LABELS: Readonly<Record<string, string>> = {
    required: "Enter a value.",
    "age-range": "Age must be a whole number from 0 to 130.",
    "empty-group": "Add at least one rule.",
    "unknown-field": "This field does not exist.",
    "unknown-operator": "This operator does not apply to the field.",
    "invalid-value": "This value does not fit the operator.",
    "unknown-combinator": "This combinator does not exist.",
};

/** A reason's words, else its code. */
export const reasonLabel = (reason: JsonValue) =>
    REASON_LABELS[String(reason)] ?? String(reason);

/** A query with one problem: an age out of range. */
export const CHECKED_QUERY: QueryDocumentJson = {
    version: 1,
    query: {
        type: "group",
        id: "root",
        combinator: "and",
        rules: [
            {
                type: "rule",
                id: "first-name",
                field: "firstName",
                operator: "startsWith",
                value: "Ad",
            },
            {
                type: "rule",
                id: "age",
                field: "age",
                operator: ">=",
                value: 150,
            },
        ],
    },
};
