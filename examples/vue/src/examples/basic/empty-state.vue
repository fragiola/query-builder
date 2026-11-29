<script setup lang="ts">
import { useQueryBuilder } from "@fragiola/query-builder-vue";
import { Plus } from "@lucide/vue";
import { Clickable } from "#/components/atoms/clickable";
import { focusAdded } from "../_kit/focus";
import * as styles from "./styles";

// The query's empty state, inside `QueryBuilder.Empty` (shown only while the root has no rules): a
// message and the add action. Its button goes away with it, so the focus moves into the new rule
// (`focusAdded`: its first control).
const { model } = useQueryBuilder();

function add(event: MouseEvent) {
    const from = event.currentTarget as HTMLElement;
    const result = model.run("rule.add", { groupId: model.get("query").id });
    if (result.ok) focusAdded(from, result.value.id);
}
</script>

<template>
    <p :class="styles.emptyText">No rules yet: add a rule to start the query.</p>
    <div :class="styles.emptyActions">
        <Clickable.Button variant="ghost" size="sm" @click="add">
            <Plus aria-hidden="true" />
            Add rule
        </Clickable.Button>
    </div>
</template>
