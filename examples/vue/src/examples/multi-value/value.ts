import type {
    JsonValue,
    RuleValueState,
    useRuleValue,
} from "@fragiola/query-builder-vue";

/** What `useRuleValue` gives, handed to the control the value calls for. */
export type ValueControl = ReturnType<typeof useRuleValue>;

/** A typed value: a number input gives text, the model holds a number. */
export const typed = (state: RuleValueState, text: string): JsonValue =>
    state.editor === "number" && text !== "" ? Number(text) : text;

export const listOf = (value: JsonValue): JsonValue[] =>
    Array.isArray(value) ? value : [];
