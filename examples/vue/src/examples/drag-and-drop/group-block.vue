<script setup lang="ts">
import {
    QueryBuilder,
    useGroup,
    useQueryBuilder,
} from "@fragiola/query-builder-vue";
import { DropIndicator } from "@fragiola/query-builder-vue/drag-and-drop";
import { FolderPlus, GripVertical, Plus, X } from "@lucide/vue";
import { computed } from "vue";
import { Clickable } from "#/components/atoms/clickable";
import { COMBINATOR_LABELS } from "../_kit/fields";
import EmptyState from "./empty-state.vue";
import { HELP_ID } from "./help";
import RuleRow from "./rule-row.vue";
import * as styles from "./styles";

// A group: its handle and header, its children, its drop indicator. Without `nodeId`, the root. A
// child group is this component again (an SFC names itself by its file: `GroupBlock`).
const props = defineProps<{ nodeId?: string }>();
const { model } = useQueryBuilder();
const { state } = useGroup(() => props.nodeId);
const root = computed(() => state.value.level === 1);
// the item elements' attributes: a stable object, so an edit renders no item again
const ITEM = { class: styles.item };
</script>

<template>
    <QueryBuilder.Group :node-id="props.nodeId" :aria-label="root ? 'Query' : `Group at level ${state.level}`"
        :class="styles.group">
        <div :class="styles.header">
            <!-- the root stays where it is: its handle is the structure's tab stop only -->
            <QueryBuilder.Handle :aria-label="root ? 'Query' : 'Move group'" :aria-describedby="HELP_ID"
                :class="styles.handle">
                <GripVertical aria-hidden="true" />
            </QueryBuilder.Handle>
            <QueryBuilder.Combinator v-slot="{ combinator }" :class="styles.combinator">{{ COMBINATOR_LABELS[combinator] }}</QueryBuilder.Combinator>
            <span :class="styles.spacer" />
            <Clickable.Button variant="ghost" size="sm" @click="model.run('rule.add', { groupId: state.nodeId })">
                <Plus aria-hidden="true" />
                Rule
            </Clickable.Button>
            <Clickable.Button variant="ghost" size="sm" @click="model.run('group.add', { groupId: state.nodeId })">
                <FolderPlus aria-hidden="true" />
                Group
            </Clickable.Button>
            <Clickable.Button v-if="!root" variant="icon" shape="square" size="sm" aria-label="Remove group"
                @click="model.run('node.remove', { nodeId: state.nodeId })">
                <X aria-hidden="true" />
            </Clickable.Button>
        </div>
        <QueryBuilder.Rules v-slot="{ child }" :class="styles.rules" :item="ITEM">
            <GroupBlock v-if="child.type === 'group'" :node-id="child.id" />
            <RuleRow v-else :node-id="child.id" />
        </QueryBuilder.Rules>
        <QueryBuilder.Empty :class="root ? styles.emptyState : styles.emptyNested">
            <EmptyState :group-id="state.nodeId" :root="root" />
        </QueryBuilder.Empty>
        <DropIndicator :class="styles.dropIndicator" />
    </QueryBuilder.Group>
</template>
