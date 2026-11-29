<script setup lang="ts">
import { useQueryBuilder } from "@fragiola/query-builder-vue";
import { FolderPlus, Plus } from "@lucide/vue";
import { Clickable } from "#/components/atoms/clickable";
import { focusAdded } from "../_kit/focus";
import * as styles from "./styles";

// A group's empty state, inside `QueryBuilder.Empty` (shown only while the group has no
// children): a message and the add actions. Its buttons go away with it, so the focus moves into
// what they add (`focusAdded`: the new node's handle, else its first control).
const props = defineProps<{ groupId: string; root: boolean }>();
const { model } = useQueryBuilder();

function add(command: "rule.add" | "group.add", event: MouseEvent) {
    const from = event.currentTarget as HTMLElement;
    const result = model.run(command, { groupId: props.groupId });
    if (result.ok) focusAdded(from, result.value.id);
}
</script>

<template>
    <p :class="styles.emptyText">
        {{ props.root ? "No rules yet: add a rule or a group to start the query." : "No rules in this group yet." }}
    </p>
    <div :class="styles.emptyActions">
        <Clickable.Button variant="ghost" size="sm" @click="add('rule.add', $event)">
            <Plus aria-hidden="true" />
            Add rule
        </Clickable.Button>
        <Clickable.Button v-if="props.root" variant="ghost" size="sm" @click="add('group.add', $event)">
            <FolderPlus aria-hidden="true" />
            Add group
        </Clickable.Button>
    </div>
</template>
