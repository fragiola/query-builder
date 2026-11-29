<script setup lang="ts">
import {
    createQueryBuilderModel,
    QueryBuilder,
} from "@fragiola/query-builder-vue";
import { FIELDS } from "../_kit/fields";
import { NESTED } from "../_kit/queries";
import GroupBlock from "./group-block.vue";
import SqlPreview from "./sql-preview.vue";
import * as styles from "./styles";

// Two flags on any node, each a command: `node.set-disabled` locks a rule or a group (the model
// refuses every edit under a locked node, and its controls get `state.disabled`), `node.set-muted`
// mutes it (it stays in the query, the formatters leave it out). The parts mark both
// (`data-disabled`, `data-muted`), for the styles; the SQL beside the query is `formatSql` of the
// document, again after every commit.
const model = createQueryBuilderModel(NESTED, { fields: FIELDS });
</script>

<template>
    <QueryBuilder.Root :model="model" :class="styles.root">
        <GroupBlock />
        <SqlPreview :model="model" />
    </QueryBuilder.Root>
</template>
