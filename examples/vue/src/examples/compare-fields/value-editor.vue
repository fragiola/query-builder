<script setup lang="ts">
import { useRuleValue } from "@fragiola/query-builder-vue";
import { computed } from "vue";
import { Input } from "#/components/atoms/fields";
import { Field } from "#/components/ui/field";
import { Select } from "#/components/ui/select";
import { fieldLabel, flatOptions, optionLabel } from "../_kit/fields";
import { ORDER_FIELDS } from "./data";
import * as styles from "./styles";

// A select of the comparable fields for the `field` source, else the datatype's control.
const { state, props, set } = useRuleValue();
const byField = computed(() => state.value.valueSource === "field");
const options = computed(() => flatOptions(state.value.options));

// a comparable field is an option `{ value: name }`: its label is the app's
function label(value: string | number | boolean) {
    return byField.value
        ? fieldLabel(ORDER_FIELDS, String(value))
        : optionLabel(
              options.value.find((option) => option.value === value) ?? {
                  value,
              },
          );
}

function onInput(event: Event) {
    const text = (event.target as HTMLInputElement).value;
    // a number input gives text: the model holds a number
    set(state.value.editor === "number" && text !== "" ? Number(text) : text);
}
</script>

<template>
    <Select.Root v-if="state.editor === 'select'"
        :items="options.map((option) => ({ value: String(option.value), label: label(option.value) }))"
        :model-value="String(state.value)" :disabled="state.disabled"
        @update:model-value="(value: unknown) => value !== null && set(String(value))">
        <Select.Trigger v-bind="props" :aria-label="byField ? 'Compared field' : 'Value'" :class="styles.select">
            <Select.Value />
        </Select.Trigger>
        <Select.Content>
            <Select.Item v-for="option in options" :key="String(option.value)" :value="String(option.value)">{{ label(option.value) }}</Select.Item>
        </Select.Content>
    </Select.Root>
    <Field.Root v-else-if="state.editor !== 'none'" :class="styles.value">
        <Field.Row>
            <Field.Body>
                <Input v-bind="props" aria-label="Value" :type="state.editor === 'checkbox' ? 'text' : state.editor"
                    :value="String(state.value ?? '')" @input="onInput" />
            </Field.Body>
        </Field.Row>
    </Field.Root>
</template>
