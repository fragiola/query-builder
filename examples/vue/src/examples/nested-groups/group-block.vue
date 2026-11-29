<script setup lang="ts">
import {
    QueryBuilder,
    useGroup,
    useQueryBuilder,
} from "@fragiola/query-builder-vue";
import { FolderPlus, Plus, Ungroup, X } from "@lucide/vue";
import { computed } from "vue";
import { Clickable } from "#/components/atoms/clickable";
import { COMBINATOR_LABELS } from "../_kit/fields";
import EmptyState from "./empty-state.vue";
import RuleRow from "./rule-row.vue";
import * as styles from "./styles";

// A group: its header, then its children with branch lines. Without `nodeId`, the root group.
// The component names itself in its template (`GroupBlock`): the recursion.
defineOptions({ name: "GroupBlock" });
const props = defineProps<{ nodeId?: string }>();
const { model } = useQueryBuilder();
const { state } = useGroup(() => props.nodeId);
const root = computed(() => state.value.level === 1);

// stable item attributes: an edit renders no item again
const ITEM = { class: styles.item };
</script>

<template>
    <QueryBuilder.Group :node-id="props.nodeId" :aria-label="root ? 'Query' : `Group at level ${state.level}`"
        :class="styles.group">
        <div :class="styles.header">
            <QueryBuilder.Not :class="styles.not">NOT</QueryBuilder.Not>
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
            <template v-if="!root">
                <Clickable.Button variant="icon" shape="square" size="sm" aria-label="Ungroup"
                    @click="model.run('group.ungroup', { groupId: state.nodeId })">
                    <Ungroup aria-hidden="true" />
                </Clickable.Button>
                <Clickable.Button variant="icon" shape="square" size="sm" aria-label="Remove group"
                    @click="model.run('node.remove', { nodeId: state.nodeId })">
                    <X aria-hidden="true" />
                </Clickable.Button>
            </template>
        </div>
        <!-- the slot reads only its scope: Vue keeps it the same, so an edit calls no child again -->
        <QueryBuilder.Rules v-slot="{ child }" :class="styles.rules" :item="ITEM">
            <GroupBlock v-if="child.type === 'group'" :node-id="child.id" />
            <RuleRow v-else :node-id="child.id" />
        </QueryBuilder.Rules>
        <QueryBuilder.Empty :class="root ? styles.emptyState : styles.emptyNested">
            <EmptyState :group-id="state.nodeId" :root="root" />
        </QueryBuilder.Empty>
    </QueryBuilder.Group>
</template>
