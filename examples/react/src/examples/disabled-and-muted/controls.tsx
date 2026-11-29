"use client";

import {
    useRuleField,
    useRuleOperator,
    useRuleValue,
} from "@fragiola/query-builder-react";
import { Input } from "#/components/atoms/fields";
import { Field } from "#/components/ui/field";
import { Select } from "#/components/ui/select";
import { Switch } from "#/components/ui/switch";
import {
    FIELDS,
    fieldLabel,
    flatOptions,
    operatorLabel,
    optionLabel,
} from "../_kit/fields";
import * as styles from "./styles";

// A rule's three controls, each Fragiola UI's element wired by a part hook. A locked rule (or one
// under a locked group) gets `state.disabled`: every control turns it into its own `disabled`.

const FIELD_ITEMS = FIELDS.map((field) => ({
    value: field.name,
    label: field.label,
}));

export function FieldSelect() {
    const { state, props, set } = useRuleField();
    return (
        <Select.Root
            items={FIELD_ITEMS}
            value={state.field}
            disabled={state.disabled}
            onValueChange={(value) => value && set(value)}
        >
            <Select.Trigger
                {...props}
                aria-label="Field"
                className={styles.select}
            >
                <Select.Value />
            </Select.Trigger>
            <Select.Content>
                {state.fields.map((name) => (
                    <Select.Item key={name} value={name}>
                        {fieldLabel(FIELDS, name)}
                    </Select.Item>
                ))}
            </Select.Content>
        </Select.Root>
    );
}

export function OperatorSelect() {
    const { state, props, set } = useRuleOperator();
    return (
        <Select.Root
            items={state.operators.map((operator) => ({
                value: operator,
                label: operatorLabel(operator),
            }))}
            value={state.operator}
            disabled={state.disabled}
            onValueChange={(value) => value && set(value)}
        >
            <Select.Trigger
                {...props}
                aria-label="Operator"
                className={styles.select}
            >
                <Select.Value />
            </Select.Trigger>
            <Select.Content>
                {state.operators.map((operator) => (
                    <Select.Item key={operator} value={operator}>
                        {operatorLabel(operator)}
                    </Select.Item>
                ))}
            </Select.Content>
        </Select.Root>
    );
}

/** What an input's text is as a value: a number for a number field (an empty input stays text). */
function typed(editor: string, text: string) {
    const number = Number(text);
    return editor === "number" && text.trim() !== "" && Number.isFinite(number)
        ? number
        : text;
}

/** One input per value: a between's two bounds side by side. */
export function ValueEditor() {
    const { state, props, set } = useRuleValue();
    if (state.editor === "none") return null;
    if (state.editor === "checkbox") {
        return (
            <Switch.Root
                {...props}
                aria-label="Value"
                checked={state.value === true}
                disabled={state.disabled}
                onCheckedChange={(checked) => set(checked)}
            >
                <Switch.Thumb />
            </Switch.Root>
        );
    }
    if (state.editor === "select") {
        const options = flatOptions(state.options);
        return (
            <Select.Root
                items={options.map((option) => ({
                    value: String(option.value),
                    label: optionLabel(option),
                }))}
                value={String(state.value)}
                disabled={state.disabled}
                onValueChange={(value) => value !== null && set(value)}
            >
                <Select.Trigger
                    {...props}
                    aria-label="Value"
                    className={styles.select}
                >
                    <Select.Value />
                </Select.Trigger>
                <Select.Content>
                    {options.map((option) => (
                        <Select.Item
                            key={String(option.value)}
                            value={String(option.value)}
                        >
                            {optionLabel(option)}
                        </Select.Item>
                    ))}
                </Select.Content>
            </Select.Root>
        );
    }
    const values = Array.isArray(state.value) ? state.value : [state.value];
    return (
        <>
            {values.map((value, index) => (
                <Field.Root
                    // biome-ignore lint/suspicious/noArrayIndexKey: a bound's place is its identity
                    key={index}
                    className={styles.value}
                >
                    <Field.Row>
                        <Field.Body>
                            <Input
                                {...props}
                                aria-label={
                                    values.length > 1
                                        ? `Value ${index + 1}`
                                        : "Value"
                                }
                                type={
                                    state.editor === "multiselect"
                                        ? "text"
                                        : state.editor
                                }
                                value={String(value ?? "")}
                                onChange={(event) =>
                                    set(
                                        Array.isArray(state.value)
                                            ? state.value.map((each, at) =>
                                                  at === index
                                                      ? typed(
                                                            state.editor,
                                                            event.target.value,
                                                        )
                                                      : each,
                                              )
                                            : typed(
                                                  state.editor,
                                                  event.target.value,
                                              ),
                                    )
                                }
                            />
                        </Field.Body>
                    </Field.Row>
                </Field.Root>
            ))}
        </>
    );
}
