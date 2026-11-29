<script setup lang="ts">
import {
    createQueryBuilderModel,
    QueryBuilder,
} from "@fragiola/query-builder-vue";
import { FIELDS } from "../_kit/fields";
import { NESTED } from "../_kit/queries";
import GroupBlock from "./group-block.vue";
import * as styles from "./styles";

// Groups inside groups. The recursion is yours: a group renders its `QueryBuilder.Rules`, whose
// slot renders a rule or, for a child group, the same `GroupBlock` again. Each group has its
// combinator (`QueryBuilder.Combinator`, a button that switches AND and OR) and its NOT
// (`QueryBuilder.Not`, a toggle); the branch lines are the item elements' styles.
const model = createQueryBuilderModel(NESTED, { fields: FIELDS });
</script>

<template>
    <QueryBuilder.Root :model="model" :class="styles.root">
        <GroupBlock />
    </QueryBuilder.Root>
</template>
