<script setup lang="ts">
import {
    createQueryBuilderModel,
    QueryBuilder,
} from "@fragiola/query-builder-vue";
import { FIELDS } from "../_kit/fields";
import { NESTED } from "../_kit/queries";
import GroupBlock from "./group-block.vue";
import SqlPanel from "./sql-panel.vue";
import * as styles from "./styles";

// The query as a SQL WHERE clause, written again on every commit. `formatSql` is parameterized by
// default: each value is a placeholder in the dialect's style (`?`, `$1`, `@p1`) and its value is
// in `params`, to hand to the driver; only the configured `fields` are written, and what it cannot
// write is in `skipped`, never thrown. `inline: true` writes escaped literals instead: an explicit
// opt-in, for display or a tool that takes no parameters.
const model = createQueryBuilderModel(NESTED, { fields: FIELDS });
</script>

<template>
    <QueryBuilder.Root :model="model" :class="styles.root">
        <GroupBlock />
        <SqlPanel />
    </QueryBuilder.Root>
</template>
