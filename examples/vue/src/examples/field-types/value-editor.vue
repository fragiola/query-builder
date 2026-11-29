<script setup lang="ts">
import {
    type FieldOption,
    type FieldOptionGroup,
    useRuleValue,
} from "@fragiola/query-builder-vue";
import { computed } from "vue";
import { Input } from "#/components/atoms/fields";
import { Field } from "#/components/ui/field";
import { Select } from "#/components/ui/select";
import { Switch } from "#/components/ui/switch";
import { flatOptions, optionLabel } from "../_kit/fields";
import * as styles from "./styles";

// The value control `state.editor` calls for (a null check, "is empty", takes no value).
const { state, props, set } = useRuleValue();
const options = computed(() => flatOptions(state.value.options));

const isGroup = (
    entry: FieldOption | FieldOptionGroup,
): entry is FieldOptionGroup => Array.isArray(entry.options);

/** A select gives text: the option's own value (a number or a boolean stays one). */
const optionValue = (text: string) =>
    options.value.find((option) => String(option.value) === text)?.value ??
    text;

/** A number input gives text: the model holds a number. */
function onInput(event: Event) {
    const text = (event.target as HTMLInputElement).value;
    set(state.value.editor === "number" && text !== "" ? Number(text) : text);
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
        @update:model-value="(value: unknown) => value !== null && set(optionValue(String(value)))">
        <Select.Trigger v-bind="props" aria-label="Value" :class="styles.select">
            <Select.Value />
        </Select.Trigger>
        <Select.Content>
            <!-- the config's groups keep their order -->
            <template v-for="(entry, index) in state.options" :key="index">
                <Select.Group v-if="isGroup(entry)">
                    <Select.Label>{{ String(entry.label) }}</Select.Label>
                    <Select.Item v-for="option in entry.options" :key="String(option.value)" :value="String(option.value)">{{ optionLabel(option) }}</Select.Item>
                </Select.Group>
                <Select.Item v-else :value="String(entry.value)">{{ optionLabel(entry) }}</Select.Item>
            </template>
        </Select.Content>
    </Select.Root>
    <Field.Root v-else :class="styles.value">
        <Field.Row>
            <Field.Body>
                <Input v-bind="props" aria-label="Value" :type="state.editor" :value="String(state.value ?? '')"
                    @input="onInput" />
            </Field.Body>
        </Field.Row>
    </Field.Root>
</template>
