<script setup lang="ts">
import { useRuleValue } from "@fragiola/query-builder-vue";
import { computed } from "vue";
import { Input } from "#/components/atoms/fields";
import { Field } from "#/components/ui/field";
import { Select } from "#/components/ui/select";
import { Switch } from "#/components/ui/switch";
import { flatOptions, optionLabel } from "../_kit/fields";
import * as styles from "./styles";

// The value control the field's datatype calls for (`state.editor`).
const { state, props, set } = useRuleValue();
const options = computed(() => flatOptions(state.value.options));

/** What an input's text is as a value: a number for a number field (an empty input stays text). */
function typed(editor: string, text: string) {
    const number = Number(text);
    return editor === "number" && text.trim() !== "" && Number.isFinite(number)
        ? number
        : text;
}
</script>

<template>
    <Switch.Root v-if="state.editor === 'checkbox'" v-bind="props" aria-label="Value"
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
    <Field.Root v-else :class="styles.value">
        <Field.Row>
            <Field.Body>
                <Input v-bind="props" aria-label="Value" :type="state.editor" :value="String(state.value ?? '')"
                    @input="(event: Event) => set(typed(state.editor, (event.target as HTMLInputElement).value))" />
            </Field.Body>
        </Field.Row>
    </Field.Root>
</template>
