<script setup lang="ts">
import { useRuleOperator } from "@fragiola/query-builder-vue";
import { computed } from "vue";
import { Select } from "#/components/ui/select";
import { operatorLabel } from "../_kit/fields";
import * as styles from "./styles";

// A rule's operator control: the operators of its field, the words the app's.
const { state, props, set } = useRuleOperator();
const items = computed(() =>
    state.value.operators.map((operator) => ({
        value: operator,
        label: operatorLabel(operator),
    })),
);
</script>

<template>
    <Select.Root :items="items" :model-value="state.operator" :disabled="state.disabled"
        @update:model-value="(value: unknown) => value && set(String(value))">
        <Select.Trigger v-bind="props" aria-label="Operator" :class="styles.select">
            <Select.Value />
        </Select.Trigger>
        <Select.Content>
            <Select.Item v-for="operator in state.operators" :key="operator" :value="operator">{{ operatorLabel(operator) }}</Select.Item>
        </Select.Content>
    </Select.Root>
</template>
