<script setup lang="ts">
import {
    QueryBuilder,
    useGroup,
    useQueryBuilder,
} from "@fragiola/query-builder-vue";
import { Plus, X } from "@lucide/vue";
import { computed } from "vue";
import { Clickable } from "#/components/atoms/clickable";
import { COMBINATOR_LABELS } from "../_kit/fields";
import EmptyState from "./empty-state.vue";
import Flags from "./flags.vue";
import GroupBlock from "./group-block.vue";
import LockToggle from "./lock-toggle.vue";
import MuteToggle from "./mute-toggle.vue";
import RuleRow from "./rule-row.vue";
import * as styles from "./styles";

// A group: its header with its lock and mute, then its children. Without `nodeId`, the root.
const props = defineProps<{ nodeId?: string }>();
const { model } = useQueryBuilder();
const { state } = useGroup(() => props.nodeId);
const root = computed(() => state.value.level === 1);
const name = computed(() =>
    root.value ? "Query" : `Group at level ${state.value.level}`,
);
// the item elements' attributes: a stable object, so an edit renders no item again
const ITEM = { class: styles.item };
</script>

<template>
    <QueryBuilder.Group :node-id="props.nodeId" :aria-label="name" :class="styles.group">
        <div :class="styles.header">
            <QueryBuilder.Combinator v-slot="{ combinator }" :class="styles.combinator">{{ COMBINATOR_LABELS[combinator] }}</QueryBuilder.Combinator>
            <Flags :muted="state.muted" :disabled="state.disabled" />
            <span :class="styles.spacer" />
            <Clickable.Button variant="ghost" size="sm" :disabled="state.disabled"
                @click="model.run('rule.add', { groupId: state.nodeId })">
                <Plus aria-hidden="true" />
                Rule
            </Clickable.Button>
            <LockToggle :node-id="state.nodeId" :label="root ? 'Lock query' : 'Lock group'" />
            <template v-if="!root">
                <MuteToggle :node-id="state.nodeId" label="Mute group" />
                <Clickable.Button variant="icon" shape="square" size="sm" aria-label="Remove group"
                    :disabled="state.disabled" @click="model.run('node.remove', { nodeId: state.nodeId })">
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
