<script setup lang="ts">
import { useRuleField } from "@fragiola/query-builder-vue";
import { Select } from "#/components/ui/select";
import { FIELDS, fieldLabel } from "../_kit/fields";
import * as styles from "./styles";

// A rule's three controls, each the kit's element wired by a composable. A locked rule (or one
// under a locked group) gets `state.disabled`: every control turns it into its own `disabled`.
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
