<script setup lang="ts">
import type { QueryBuilderModel } from "@fragiola/query-builder-vue";
import { formatSql } from "@fragiola/query-builder-vue/format/sql";
import { computed, onScopeDispose, shallowRef } from "vue";
import { ORDER_FIELDS } from "./data";
import * as styles from "./styles";

// The query as a SQL condition (values inline), written again after every commit. It reads the
// root group, the same object until a commit changes it, into a shallow ref: the query never
// enters Vue's deep reactivity.
const props = defineProps<{ model: QueryBuilderModel }>();
const query = shallowRef(props.model.get("query"));
onScopeDispose(
    props.model.subscribe(() => {
        query.value = props.model.get("query");
    }),
);
const sql = computed(
    () => formatSql(query.value, { fields: ORDER_FIELDS, inline: true }).sql,
);
</script>

<template>
    <pre data-testid="sql" :class="styles.sql">{{ sql }}</pre>
</template>
