// The demo's fields, as app data: the package reads `name`, `datatype`, `values`, `valueSources`
// and `validator`; a `label` is the app's own key, which the examples render (the package renders
// no text). Copy this file and change it freely.
import type {
    FieldConfig,
    FieldOption,
    FieldOptionGroup,
} from "@fragiola/query-builder-angular";

/** A field with the label the examples show. */
export type DemoField = FieldConfig & { readonly label: string };

/** People in a membership list: a field of each datatype. */
export const FIELDS: readonly DemoField[] = [
    { name: "firstName", label: "First name", datatype: "text" },
    { name: "lastName", label: "Last name", datatype: "text" },
    { name: "age", label: "Age", datatype: "number" },
    { name: "isMember", label: "Member", datatype: "boolean" },
    { name: "joined", label: "Joined", datatype: "date" },
    {
        name: "plan",
        label: "Plan",
        datatype: "select",
        values: [
            { value: "free", label: "Free" },
            { value: "pro", label: "Pro" },
            { value: "team", label: "Team" },
        ],
    },
];

/** The operators' labels: the names are the package's, the words are the app's. */
export const OPERATOR_LABELS: Readonly<Record<string, string>> = {
    "=": "is",
    "!=": "is not",
    "<": "less than",
    "<=": "at most",
    ">": "greater than",
    ">=": "at least",
    contains: "contains",
    notContains: "does not contain",
    startsWith: "starts with",
    notStartsWith: "does not start with",
    endsWith: "ends with",
    notEndsWith: "does not end with",
    in: "is one of",
    notIn: "is none of",
    between: "is between",
    notBetween: "is not between",
    null: "is empty",
    notNull: "is not empty",
};

/** The combinators' labels. */
export const COMBINATOR_LABELS: Readonly<Record<string, string>> = {
    and: "AND",
    or: "OR",
};

/** A field's label among `fields`, else its name. */
export function fieldLabel(fields: readonly DemoField[], name: string): string {
    return fields.find((field) => field.name === name)?.label ?? name;
}

/** An operator's label, else its name. */
export function operatorLabel(operator: string): string {
    return OPERATOR_LABELS[operator] ?? operator;
}

/** The options of a select's value, flattened from their groups. */
export function flatOptions(
    options: readonly (FieldOption | FieldOptionGroup)[],
): FieldOption[] {
    return options.flatMap((option) =>
        Array.isArray(option.options)
            ? [...(option as FieldOptionGroup).options]
            : [option as FieldOption],
    );
}

/** An option's label (its `label`, else its value). */
export function optionLabel(option: FieldOption): string {
    return typeof option.label === "string"
        ? option.label
        : String(option.value);
}
