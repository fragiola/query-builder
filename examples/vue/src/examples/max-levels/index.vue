<script setup lang="ts">
import {
    createQueryBuilderModel,
    QueryBuilder,
} from "@fragiola/query-builder-vue";
import { FIELDS } from "../_kit/fields";
import GroupBlock from "./group-block.vue";
import { MAX_LEVELS } from "./levels";
import { DEEP } from "./query";
import * as styles from "./styles";

// The model's `maxLevels` refuses any command that would put a group past the limit (`group.add`,
// `node.group`, a move). The app asks before it offers: `model.can` disables the button, and
// `model.check` gives the refusal, which the app words beside the button (`aria-describedby`).
const model = createQueryBuilderModel(DEEP, {
    fields: FIELDS,
    maxLevels: MAX_LEVELS,
});
</script>

<template>
    <QueryBuilder.Root :model="model" :class="styles.root">
        <GroupBlock />
    </QueryBuilder.Root>
</template>
