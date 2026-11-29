import type {
    injectRuleValue,
    JsonValue,
    RuleValueState,
} from "@fragiola/query-builder-angular";

/** What `injectRuleValue` gives, handed to the control the value calls for. */
export type ValueControl = ReturnType<typeof injectRuleValue>;

/** A typed value: a number input gives text, the model holds a number. */
export const typed = (state: RuleValueState, text: string): JsonValue =>
    state.editor === "number" && text !== "" ? Number(text) : text;

export const listOf = (value: JsonValue): JsonValue[] =>
    Array.isArray(value) ? value : [];
