<script setup lang="ts">
import { useRuleField } from "@fragiola/query-builder-vue";
import { computed } from "vue";
import { Badge } from "#/components/atoms/badge";
import { DATATYPE_LABELS, TYPED_FIELDS } from "./data";

// The rule's field's datatype, from the app's own config: it re-renders when the field changes.
const { state } = useRuleField();
const datatype = computed(
    () =>
        TYPED_FIELDS.find((field) => field.name === state.value.field)
            ?.datatype ?? "text",
);
</script>

<template>
    <Badge variant="outline" data-testid="datatype">{{ DATATYPE_LABELS[datatype] }}</Badge>
</template>
