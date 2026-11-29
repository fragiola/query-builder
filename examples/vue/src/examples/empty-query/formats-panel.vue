<script setup lang="ts">
import { useQueryBuilder } from "@fragiola/query-builder-vue";
import { formatCel } from "@fragiola/query-builder-vue/format/cel";
import { formatJsonLogic } from "@fragiola/query-builder-vue/format/jsonlogic";
import { formatMongoDb } from "@fragiola/query-builder-vue/format/mongodb";
import { formatSql } from "@fragiola/query-builder-vue/format/sql";
import { computed, onScopeDispose, shallowRef } from "vue";
import { FIELDS } from "../_kit/fields";
import Output from "./output.vue";
import * as styles from "./styles";

// The four outputs of the current query, side by side. It subscribes to the model itself:
// `get("query")` keeps its identity until a commit changes the query, so only this panel (and
// the edited control) renders again while typing. A shallow ref: the query is frozen data, never
// made reactive.
const { model } = useQueryBuilder();
const query = shallowRef(model.get("query"));
onScopeDispose(
    model.subscribe(() => {
        query.value = model.get("query");
    }),
);
const outputs = computed(() => {
    const options = { fields: FIELDS };
    const sql = formatSql(query.value, options);
    const mongo = formatMongoDb(query.value, options);
    const logic = formatJsonLogic(query.value, options);
    const cel = formatCel(query.value, options);
    return [
        {
            id: "sql",
            label: "SQL",
            text: sql.sql,
            skipped: sql.skipped.length,
        },
        {
            id: "mongodb",
            label: "MongoDB",
            text: JSON.stringify(mongo.query, null, 2),
            skipped: mongo.skipped.length,
        },
        {
            id: "jsonlogic",
            label: "JsonLogic",
            text: JSON.stringify(logic.logic, null, 2),
            skipped: logic.skipped.length,
        },
        {
            id: "cel",
            label: "CEL",
            text: cel.cel,
            skipped: cel.skipped.length,
        },
    ];
});
</script>

<template>
    <div :class="styles.panel">
        <Output v-for="output in outputs" :key="output.id" v-bind="output" />
    </div>
</template>
