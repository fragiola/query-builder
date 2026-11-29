<script setup lang="ts">
import type { QueryBuilderModel } from "@fragiola/query-builder-vue";
import { formatSql } from "@fragiola/query-builder-vue/format/sql";
import { computed, onScopeDispose, shallowRef } from "vue";
import { FIELDS } from "../_kit/fields";
import * as styles from "./styles";

// The query as SQL: the model's document after each commit, muted nodes left out.
const props = defineProps<{ model: QueryBuilderModel }>();
// the root group keeps its identity until a commit changes the query (a shallow ref: the query
// is frozen data, never made reactive)
const query = shallowRef(props.model.get("query"));
onScopeDispose(
    props.model.subscribe(() => {
        query.value = props.model.get("query");
    }),
);
const formatted = computed(() => {
    // a new root is a new document
    query.value;
    return formatSql(props.model.get("query-json"), { fields: FIELDS });
});
</script>

<template>
    <section aria-label="SQL" :class="styles.preview">
        <h2 :class="styles.previewTitle">WHERE</h2>
        <pre data-testid="sql" :class="styles.sql">{{ formatted.sql }}</pre>
        <p :class="styles.params">Parameters: {{ formatted.params.map((param) => JSON.stringify(param)).join(", ") }}</p>
    </section>
</template>
