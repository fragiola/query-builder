<script setup lang="ts">
import {
    createQueryBuilderModel,
    QueryBuilder,
} from "@fragiola/query-builder-vue";
import { FIELDS } from "../_kit/fields";
import FormatsPanel from "./formats-panel.vue";
import GroupBlock from "./group-block.vue";
import * as styles from "./styles";

/** A document with no rules yet: the builder shows its empty state. */
const EMPTY = {
    version: 1,
    query: { type: "group", combinator: "and", rules: [] },
} as const;

// A query that starts with no rules. `QueryBuilder.Empty` renders the app's empty state (a message
// and the add actions) only while a group has no children: at the root here, and in a new group.
// An empty group is no condition, so every format writes its match-all for an empty query (SQL
// `1 = 1`, MongoDB `{}`, JsonLogic and CEL `true`), and an unfinished group never empties the
// result: an empty `or` inside an `and` is left out.
const model = createQueryBuilderModel(EMPTY, { fields: FIELDS });
</script>

<template>
    <QueryBuilder.Root :model="model" :class="styles.root">
        <GroupBlock />
        <FormatsPanel />
    </QueryBuilder.Root>
</template>
