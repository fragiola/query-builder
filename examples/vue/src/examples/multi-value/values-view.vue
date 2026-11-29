<script setup lang="ts">
import type { QueryBuilderModel } from "@fragiola/query-builder-vue";
import { computed, onUnmounted, shallowRef } from "vue";
import * as styles from "./styles";

// Each rule's value as the document holds it, read again after every commit (a shallow ref: the
// query is frozen data, never made reactive).
const props = defineProps<{ model: QueryBuilderModel }>();
const query = shallowRef(props.model.get("query"));
onUnmounted(
    props.model.subscribe(() => {
        query.value = props.model.get("query");
    }),
);
const text = computed(() =>
    query.value.rules
        .map((node) =>
            node.type === "rule"
                ? `${node.field} ${node.operator} ${JSON.stringify(node.value)}`
                : "",
        )
        .join("\n"),
);
</script>

<template>
    <pre data-testid="values" :class="styles.values">{{ text }}</pre>
</template>
