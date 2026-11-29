<script setup lang="ts">
import { useRuleField } from "@fragiola/query-builder-vue";
import { Select } from "#/components/ui/select";
import { fieldLabel } from "../_kit/fields";
import { BASIC_FIELDS } from "./fields";
import * as styles from "./styles";

const { state, props, set } = useRuleField();
const ITEMS = BASIC_FIELDS.map((field) => ({
    value: field.name,
    label: field.label,
}));
</script>

<template>
    <Select.Root :items="ITEMS" :model-value="state.field" :disabled="state.disabled"
        @update:model-value="(value: unknown) => value && set(String(value))">
        <Select.Trigger v-bind="props" aria-label="Field" :class="styles.select">
            <Select.Value />
        </Select.Trigger>
        <Select.Content>
            <Select.Item v-for="name in state.fields" :key="name" :value="name">{{ fieldLabel(BASIC_FIELDS, name) }}</Select.Item>
        </Select.Content>
    </Select.Root>
</template>
