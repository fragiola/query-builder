// What a rule's value must look like for its operator and value source, and what it starts as.

import type { ResolvedField } from "../config/resolve-fields";
import { arityOf, defaultValueOf } from "../config/resolve-fields";
import type { ValueSource } from "../document/query-types";
import type { JsonValue } from "../schema/json-schema";
import type { ModelCore } from "./define";

/** Why a value does not fit its operator (`between` takes two bounds, `in` a list), if it does not. */
export function valueProblem(
    core: ModelCore,
    operator: string,
    value: JsonValue,
): string | undefined {
    const arity = arityOf(core.config, operator);
    const list = Array.isArray(value);
    if (arity === 0) return value === null ? undefined : "must be null";
    if (arity === "n") return list ? undefined : "must be an array";
    if (arity === 2) {
        return list && value.length === 2
            ? undefined
            : "must be an array of two bounds";
    }
    return list ? "must be a single value" : undefined;
}

/** The value a rule starts with for its field, operator and value source. */
export function startValue(
    core: ModelCore,
    field: ResolvedField,
    operator: string,
    source: ValueSource = "value",
): JsonValue {
    if (source === "value") return defaultValueOf(core.config, field, operator);
    const name = field.comparableFields[0]?.value ?? "";
    const arity = arityOf(core.config, operator);
    return arity === 0
        ? null
        : arity === "n"
          ? []
          : arity === 2
            ? [name, name]
            : name;
}
