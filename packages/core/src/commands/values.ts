// What a rule's value must look like for its operator, and a joined multi-value string read as its
// list (`between` "1,5" is [1, 5] on a number field).

import type { ResolvedConfig } from "../config/resolve-fields";
import { arityOf } from "../config/resolve-fields";
import type { Rule } from "../document/query-types";
import { splitValues, typedValue } from "../document/split-values";
import type { JsonValue } from "../schema/json-schema";
import type { ModelCore } from "./define";

/**
 * A rule's value as the model keeps it: a joined string of a two-bound or list operator split into
 * its parts, typed by the field's datatype (a value source of `field` keeps names as they are);
 * any other value as given.
 */
export function normalValue(
    config: ResolvedConfig,
    rule: Pick<Rule, "field" | "operator" | "valueSource">,
    value: JsonValue,
): JsonValue {
    const split = splitValues(value, arityOf(config, rule.operator));
    return split === value || rule.valueSource === "field"
        ? split
        : typedValue(split, config.fields.get(rule.field)?.datatype);
}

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
