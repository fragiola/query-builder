<script setup lang="ts">
import { type JsonValue, useRuleValue } from "@fragiola/query-builder-vue";
import { computed } from "vue";
import { Input } from "#/components/atoms/fields";
import { Field } from "#/components/ui/field";
import { Select } from "#/components/ui/select";
import { Switch } from "#/components/ui/switch";
import { flatOptions, optionLabel } from "../_kit/fields";
import * as styles from "./styles";

// One input per value: a between's two bounds side by side, a list's values comma-free.
const { state, props, set } = useRuleValue();
const options = computed(() => flatOptions(state.value.options));
const values = computed<readonly JsonValue[]>(() =>
    Array.isArray(state.value.value) ? state.value.value : [state.value.value],
);

/** What an input's text is as a value: a number for a number field (an empty input stays text). */
function typed(editor: string, text: string) {
    const number = Number(text);
    return editor === "number" && text.trim() !== "" && Number.isFinite(number)
        ? number
        : text;
}

/** The value with the input at `index` typed into it. */
function edit(index: number, event: Event) {
    const { editor, value } = state.value;
    const text = (event.target as HTMLInputElement).value;
    set(
        Array.isArray(value)
            ? value.map((each, at) =>
                  at === index ? typed(editor, text) : each,
              )
            : typed(editor, text),
    );
}
</script>

<template>
    <template v-if="state.editor === 'none'" />
    <Switch.Root v-else-if="state.editor === 'checkbox'" v-bind="props" aria-label="Value"
        :checked="state.value === true" @checked-change="(checked: boolean) => set(checked)">
        <Switch.Thumb />
    </Switch.Root>
    <Select.Root v-else-if="state.editor === 'select'"
        :items="options.map((option) => ({ value: String(option.value), label: optionLabel(option) }))"
        :model-value="String(state.value)" :disabled="state.disabled"
        @update:model-value="(value: unknown) => value !== null && set(String(value))">
        <Select.Trigger v-bind="props" aria-label="Value" :class="styles.select">
            <Select.Value />
        </Select.Trigger>
        <Select.Content>
            <Select.Item v-for="option in options" :key="String(option.value)" :value="String(option.value)">{{ optionLabel(option) }}</Select.Item>
        </Select.Content>
    </Select.Root>
    <template v-else>
        <!-- a bound's place is its identity -->
        <Field.Root v-for="(value, index) in values" :key="index" :class="styles.value">
            <Field.Row>
                <Field.Body>
                    <Input v-bind="props" :aria-label="values.length > 1 ? `Value ${index + 1}` : 'Value'"
                        :type="state.editor === 'multiselect' ? 'text' : state.editor"
                        :value="String(value ?? '')" @input="(event: Event) => edit(index, event)" />
                </Field.Body>
            </Field.Row>
        </Field.Root>
    </template>
</template>
