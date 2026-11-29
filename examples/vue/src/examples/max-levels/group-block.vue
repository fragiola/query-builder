<script setup lang="ts">
import {
    QueryBuilder,
    useGroup,
    useQueryBuilder,
} from "@fragiola/query-builder-vue";
import { Plus, X } from "@lucide/vue";
import { computed } from "vue";
import { Badge } from "#/components/atoms/badge";
import { Clickable } from "#/components/atoms/clickable";
import { COMBINATOR_LABELS } from "../_kit/fields";
import AddGroup from "./add-group.vue";
import EmptyState from "./empty-state.vue";
import GroupBlock from "./group-block.vue";
import { MAX_LEVELS } from "./levels";
import RuleRow from "./rule-row.vue";
import * as styles from "./styles";

// A group: its header, then its children. Without `nodeId`, the root group.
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
            <QueryBuilder.Combinator v-slot="{ combinator }" :class="styles.combinator">{{ COMBINATOR_LABELS[combinator] }}</QueryBuilder.Combinator>
            <Badge variant="outline">Level {{ state.level }} of {{ MAX_LEVELS }}</Badge>
            <span :class="styles.spacer" />
            <Clickable.Button variant="ghost" size="sm" @click="model.run('rule.add', { groupId: state.nodeId })">
                <Plus aria-hidden="true" />
                Rule
            </Clickable.Button>
            <!-- the level is part of the group's state: a move renders it again, and the check -->
            <AddGroup :group-id="state.nodeId" :level="state.level" />
            <Clickable.Button v-if="!root" variant="icon" shape="square" size="sm" aria-label="Remove group"
                @click="model.run('node.remove', { nodeId: state.nodeId })">
                <X aria-hidden="true" />
            </Clickable.Button>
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
