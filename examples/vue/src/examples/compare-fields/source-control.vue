<script setup lang="ts">
import {
    useRuleValueSource,
    type ValueSource,
} from "@fragiola/query-builder-vue";
import { SegmentedControl } from "#/components/ui/segmented-control";

// Where the value comes from, shown only for a field that allows more than one source.
const { state, props, set } = useRuleValueSource();

/** The value sources' labels: the names are the package's, the words are the app's. */
const SOURCE_LABELS: Readonly<Record<ValueSource, string>> = {
    value: "Value",
    field: "Field",
};
</script>

<template>
    <SegmentedControl.Root v-if="state.valueSources.length >= 2" v-bind="props" aria-label="Compare with"
        :model-value="state.valueSource" @update:model-value="(value: unknown) => value && set(value as ValueSource)">
        <SegmentedControl.Item v-for="source in state.valueSources" :key="source" :value="source">
            <SegmentedControl.ItemText>{{ SOURCE_LABELS[source] }}</SegmentedControl.ItemText>
        </SegmentedControl.Item>
    </SegmentedControl.Root>
</template>
