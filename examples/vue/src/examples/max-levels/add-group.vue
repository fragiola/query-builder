<script setup lang="ts">
import { useQueryBuilder } from "@fragiola/query-builder-vue";
import { FolderPlus } from "@lucide/vue";
import { computed, useId } from "vue";
import { Clickable } from "#/components/atoms/clickable";
import { MAX_LEVELS } from "./levels";
import * as styles from "./styles";

// The group's "Group" button, offered only when the model would take it: `model.check` is a dry
// run of `group.add`, with the refusal when it would not. Read again when the group's level
// changes (the model is no reactive state: the props are what the computed follows).
const props = defineProps<{ groupId: string; level: number }>();
const { model } = useQueryBuilder();
const reasonId = useId();
const reason = computed(() => {
    const check = model.check("group.add", { groupId: props.groupId });
    if (check.ok) return undefined;
    return props.level >= MAX_LEVELS
        ? `Groups go at most ${MAX_LEVELS} levels deep.`
        : check.error.message;
});
</script>

<template>
    <Clickable.Button variant="ghost" size="sm" :disabled="reason !== undefined"
        :aria-describedby="reason ? reasonId : undefined" @click="model.run('group.add', { groupId: props.groupId })">
        <FolderPlus aria-hidden="true" />
        Group
    </Clickable.Button>
    <span v-if="reason" :id="reasonId" :class="styles.reason">{{ reason }}</span>
</template>
