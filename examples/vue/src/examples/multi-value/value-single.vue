<script setup lang="ts">
import { computed } from "vue";
import { Input } from "#/components/atoms/fields";
import { Field } from "#/components/ui/field";
import { Select } from "#/components/ui/select";
import { flatOptions, optionLabel } from "../_kit/fields";
import * as styles from "./styles";
import { typed, type ValueControl } from "./value";

// One value: an input of the editor's type, or a select of the field's options.
const { control } = defineProps<{ control: ValueControl }>();
const { state, props, set } = control;
const options = computed(() => flatOptions(state.value.options));
</script>

<template>
    <Select.Root v-if="state.editor === 'select'"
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
                    @input="(event: Event) => set(typed(state, (event.target as HTMLInputElement).value))" />
            </Field.Body>
        </Field.Row>
    </Field.Root>
</template>
