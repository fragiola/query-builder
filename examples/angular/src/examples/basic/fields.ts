import { type DemoField, FIELDS } from "../_kit/fields";

/** Fewer operators than the datatypes give: one value each (`multi-value` shows the others). */
export const BASIC_FIELDS: readonly DemoField[] = FIELDS.map((field) => ({
    ...field,
    operators:
        field.datatype === "text"
            ? ["=", "!=", "contains", "startsWith"]
            : field.datatype === "number" || field.datatype === "date"
              ? ["=", "!=", "<", ">", ">="]
              : ["=", "!="],
}));
