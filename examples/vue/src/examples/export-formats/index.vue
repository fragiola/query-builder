<script setup lang="ts">
import {
    createQueryBuilderModel,
    QueryBuilder,
} from "@fragiola/query-builder-vue";
import { FIELDS } from "../_kit/fields";
import { NESTED } from "../_kit/queries";
import FormatsPanel from "./formats-panel.vue";
import GroupBlock from "./group-block.vue";
import * as styles from "./styles";

// One query, three targets, each formatter on its own subpath (an app bundles only the ones it
// imports): a MongoDB filter (`formatMongoDb`), a JsonLogic rule (`formatJsonLogic`), a CEL
// expression (`formatCel`). Each takes the query and the fields (only those are written, numbers
// typed by their datatype) and returns its output with what it `skipped`, never a throw.
const model = createQueryBuilderModel(NESTED, { fields: FIELDS });
</script>

<template>
    <QueryBuilder.Root :model="model" :class="styles.root">
        <GroupBlock />
        <FormatsPanel />
    </QueryBuilder.Root>
</template>
