<script setup lang="ts">
import { useQueryBuilder } from "@fragiola/query-builder-vue";
import { Plus } from "@lucide/vue";
import { Clickable } from "#/components/atoms/clickable";

const { model } = useQueryBuilder();
</script>

<template>
    <Clickable.Button variant="ghost" size="sm" @click="model.run('rule.add', { groupId: model.get('query').id })">
        <Plus aria-hidden="true" />
        Add rule
    </Clickable.Button>
</template>
