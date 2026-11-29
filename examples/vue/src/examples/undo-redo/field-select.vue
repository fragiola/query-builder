<script setup lang="ts">
import { useRuleField } from "@fragiola/query-builder-vue";
import { Select } from "#/components/ui/select";
import { FIELDS, fieldLabel } from "../_kit/fields";
import * as styles from "./styles";

// A rule's field control, the kit's select wired by its composable: the same as in
// `nested-groups`, copied so that this folder is whole on its own.
const { state, props, set } = useRuleField();
const FIELD_ITEMS = FIELDS.map((field) => ({
    value: field.name,
    label: field.label,
}));
</script>

<template>
    <Select.Root :items="FIELD_ITEMS" :model-value="state.field" :disabled="state.disabled"
        @update:model-value="(value: unknown) => value && set(String(value))">
        <Select.Trigger v-bind="props" aria-label="Field" :class="styles.select">
            <Select.Value />
        </Select.Trigger>
        <Select.Content>
            <Select.Item v-for="name in state.fields" :key="name" :value="name">{{ fieldLabel(FIELDS, name) }}</Select.Item>
        </Select.Content>
    </Select.Root>
</template>
