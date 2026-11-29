// What a rule's value must look like for its operator.

import { arityOf } from "../config/resolve-fields";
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
    return arity === 0
        ? value === null
            ? undefined
            : "must be null"
        : arity === "n"
          ? list
              ? undefined
              : "must be an array"
          : arity === 2
            ? list && value.length === 2
                ? undefined
                : "must be an array of two bounds"
            : list
              ? "must be a single value"
              : undefined;
}
