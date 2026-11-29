<script setup lang="ts">
import type { QueryBuilderModel } from "@fragiola/query-builder-vue";
import { CircleAlert, CircleCheck } from "@lucide/vue";
import { onScopeDispose, shallowRef } from "vue";
import { Badge } from "#/components/atoms/badge";
import * as styles from "./styles";

// Whether the whole query is valid, and how many nodes are not: read again after every commit.
const props = defineProps<{ model: QueryBuilderModel }>();
const read = () => ({
    valid: props.model.is("query-valid"),
    problems: Object.values(props.model.get("validation")).filter(
        (each) => !each.valid,
    ).length,
});
const status = shallowRef(read());
onScopeDispose(
    props.model.subscribe(() => {
        status.value = read();
    }),
);
</script>

<template>
    <output data-testid="status">
        <Badge :class="styles.status(status.valid)">
            <CircleCheck v-if="status.valid" aria-hidden="true" />
            <CircleAlert v-else aria-hidden="true" />
            {{ status.valid ? "Valid query" : `Invalid query: ${status.problems} ${status.problems === 1 ? "problem" : "problems"}` }}
        </Badge>
    </output>
</template>
