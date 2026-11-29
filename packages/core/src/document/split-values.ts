// A multi-value rule's value stored as a joined string (`between` "1,5", `in` "a, b ,c"), as older
// documents and other tools write it, read as the list it means (Epic #26, Issue #24). One pure
// module that the model (at load and in the rule commands) and the formatters (on raw documents)
// both import: it holds no model code, so a formatter that imports it carries nothing else of the
// root. The separator is a comma only: a text bound that holds a comma is stored as an array.
import type { Arity } from "../config/config-types";
import type { JsonValue } from "../schema/json-schema";

/** The arity of a built-in operator: none for null checks, two bounds, a list, else one value. */
export function builtInArity(operator: string): Arity {
    return /^(not)?null$/i.test(operator)
        ? 0
        : /between$/i.test(operator)
          ? 2
          : /^(not)?in$/i.test(operator)
            ? "n"
            : 1;
}

/**
 * A joined string's parts for a two-bound (`2`) or list (`"n"`) operator, each trimmed: exactly
 * two non-empty bounds for `2`, non-empty items for `"n"`. Any other value, or a string that does
 * not split that way (`"1"`, `"1,2,3"`, `"1 and 5"` for a between), is given back as it is.
 */
export function splitValues(value: JsonValue, arity: Arity): JsonValue {
    if (typeof value !== "string" || (arity !== 2 && arity !== "n"))
        return value;
    const parts = value.split(",").map((part) => part.trim());
    return parts.includes("") || (arity === 2 && parts.length !== 2)
        ? value
        : parts;
}

/** A number field's numeric strings as numbers (each of a list's); other values as they are. */
export function typedValue(
    value: JsonValue,
    datatype: string | undefined,
): JsonValue {
    if (datatype !== "number") return value;
    if (Array.isArray(value))
        return value.map((each) => typedValue(each, datatype));
    return typeof value === "string" &&
        value.trim() !== "" &&
        Number.isFinite(Number(value))
        ? Number(value)
        : value;
}
