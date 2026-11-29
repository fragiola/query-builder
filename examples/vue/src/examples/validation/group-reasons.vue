<script setup lang="ts">
import { useGroup, useQueryBuilder } from "@fragiola/query-builder-vue";
import { computed } from "vue";
import { reasonLabel } from "./data";
import * as styles from "./styles";

// The root group's reasons (the query validator's: an empty group), shown while it is invalid.
const { model } = useQueryBuilder();
const { state } = useGroup();
const reasons = computed(() =>
    state.value.invalid
        ? (model.get("validation-by", { nodeId: state.value.nodeId })
              ?.reasons ?? [])
        : [],
);
</script>

<template>
    <ul data-testid="group-reasons" :class="styles.reasons">
        <li v-for="reason in reasons" :key="String(reason)">{{ reasonLabel(reason) }}</li>
    </ul>
</template>
