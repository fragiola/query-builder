<script setup lang="ts">
import {
    createQueryBuilderModel,
    QueryBuilder,
} from "@fragiola/query-builder-vue";
import { COMBINATOR_LABELS } from "../_kit/fields";
import { SIMPLE } from "../_kit/queries";
import AddRule from "./add-rule.vue";
import EmptyState from "./empty-state.vue";
import { BASIC_FIELDS } from "./fields";
import RuleRow from "./rule-row.vue";
import * as styles from "./styles";

// A query you assemble yourself: the root group, its combinator, its rules. The package renders
// no control: each select and input is the kit's, wired by a composable (`useRuleField`,
// `useRuleOperator`, `useRuleValue` give `{ state, props, set }`). Typing in a value re-renders
// that value's input only.
const model = createQueryBuilderModel(SIMPLE, { fields: BASIC_FIELDS });
</script>

<template>
    <QueryBuilder.Root :model="model" :class="styles.root">
        <QueryBuilder.Group aria-label="Query" :class="styles.group">
            <div :class="styles.header">
                <QueryBuilder.Combinator v-slot="{ combinator }" :class="styles.combinator">{{ COMBINATOR_LABELS[combinator] }}</QueryBuilder.Combinator>
                <AddRule />
            </div>
            <!-- the slot reads only its scope: Vue keeps it the same, so an edit calls no child again -->
            <QueryBuilder.Rules v-slot="{ child }" :class="styles.rules">
                <RuleRow :node-id="child.id" />
            </QueryBuilder.Rules>
            <QueryBuilder.Empty :class="styles.emptyState">
                <EmptyState />
            </QueryBuilder.Empty>
        </QueryBuilder.Group>
    </QueryBuilder.Root>
</template>
