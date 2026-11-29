// The built-in operators and what each datatype allows, as short space-separated lists (they cost
// fewer bytes than arrays of strings). Their arities are `builtInArity`, in
// `src/document/split-values.ts`, which the formatters share.
import type { Datatype } from "./config-types";

/** The operators of each datatype, in the order a control lists them. */
export const DATATYPE_OPERATORS: Readonly<Record<Datatype, string>> = {
    text: "= != contains notContains startsWith notStartsWith endsWith notEndsWith in notIn null notNull",
    number: "= != < <= > >= between notBetween in notIn null notNull",
    date: "= != < <= > >= between notBetween null notNull",
    boolean: "= null notNull",
    select: "= != in notIn null notNull",
};
