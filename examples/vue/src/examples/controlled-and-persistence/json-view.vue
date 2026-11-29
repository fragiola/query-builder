<script setup lang="ts">
import { useQueryBuilder } from "@fragiola/query-builder-vue";
import { computed, onScopeDispose, shallowRef, useId } from "vue";
import * as styles from "./styles";

// The document as JSON, written again on every commit. `get("query")` keeps its identity until a
// commit changes the query (a shallow ref of it: the query never enters Vue's deep reactivity), so
// this view (and the edited control) is all that renders again while typing; the document around
// it is `{ version: 1, query }`, what `get("query-json")` gives.
const { model } = useQueryBuilder();
const query = shallowRef(model.get("query"));
onScopeDispose(
    model.subscribe(() => {
        query.value = model.get("query");
    }),
);
const json = computed(() =>
    JSON.stringify({ version: 1, query: query.value }, null, 2),
);
const caption = useId();
</script>

<template>
    <section :aria-labelledby="caption" :class="styles.panel">
        <span :id="caption" :class="styles.caption">Document</span>
        <!-- a scrolling block takes the keyboard -->
        <pre tabindex="0" data-testid="json" :class="styles.code">{{ json }}</pre>
    </section>
</template>
