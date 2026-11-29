<script setup lang="ts">
import { useRuleValue } from "@fragiola/query-builder-vue";
import { computed } from "vue";
import { Input } from "#/components/atoms/fields";
import { Field } from "#/components/ui/field";
import { Select } from "#/components/ui/select";
import { Switch } from "#/components/ui/switch";
import { flatOptions, optionLabel } from "../_kit/fields";
import * as styles from "./styles";

// The value control `state.editor` calls for; `aria-invalid` comes with `props`.
defineProps<{ describedBy: string }>();
const { state, props, set } = useRuleValue();
const options = computed(() => flatOptions(state.value.options));

function onInput(event: Event) {
    const text = (event.target as HTMLInputElement).value;
    // a number input gives text: the model holds a number (an emptied one stays "", which the
    // validator reports)
    set(state.value.editor === "number" && text !== "" ? Number(text) : text);
}
</script>

<template>
    <Switch.Root v-if="state.editor === 'checkbox'" v-bind="props" aria-label="Value" :aria-describedby="describedBy"
        :checked="state.value === true" @checked-change="(checked: boolean) => set(checked)">
        <Switch.Thumb />
    </Switch.Root>
    <Select.Root v-else-if="state.editor === 'select'"
        :items="options.map((option) => ({ value: String(option.value), label: optionLabel(option) }))"
        :model-value="String(state.value)" :disabled="state.disabled"
        @update:model-value="(value: unknown) => value !== null && set(String(value))">
        <Select.Trigger v-bind="props" aria-label="Value" :aria-describedby="describedBy" :class="styles.select">
            <Select.Value />
        </Select.Trigger>
        <Select.Content>
            <Select.Item v-for="option in options" :key="String(option.value)" :value="String(option.value)">{{ optionLabel(option) }}</Select.Item>
        </Select.Content>
    </Select.Root>
    <Field.Root v-else-if="state.editor !== 'none'" :class="styles.value">
        <Field.Row>
            <Field.Body>
                <Input v-bind="props" aria-label="Value" :aria-describedby="describedBy" :type="state.editor"
                    :value="String(state.value ?? '')" @input="onInput" />
            </Field.Body>
        </Field.Row>
    </Field.Root>
</template>
