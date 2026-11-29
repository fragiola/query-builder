// The built-in operators and what each datatype allows, as short space-separated lists (they cost
// fewer bytes than arrays of strings).
import type { Arity, Datatype } from "./config-types";

/** The operators of each datatype, in the order a control lists them. */
export const DATATYPE_OPERATORS: Readonly<Record<Datatype, string>> = {
    text: "= != contains notContains startsWith notStartsWith endsWith notEndsWith in notIn null notNull",
    number: "= != < <= > >= between notBetween in notIn null notNull",
    date: "= != < <= > >= between notBetween null notNull",
    boolean: "= null notNull",
    select: "= != in notIn null notNull",
};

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
