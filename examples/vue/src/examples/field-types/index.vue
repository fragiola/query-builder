<script setup lang="ts">
import {
    createQueryBuilderModel,
    QueryBuilder,
} from "@fragiola/query-builder-vue";
import { COMBINATOR_LABELS } from "../_kit/fields";
import AddRule from "./add-rule.vue";
import { TYPED_FIELDS, TYPED_QUERY } from "./data";
import EmptyState from "./empty-state.vue";
import RuleRow from "./rule-row.vue";
import * as styles from "./styles";

// One field of each datatype. A field's `datatype` decides what the package offers its rule: the
// operators (`useRuleOperator`'s `state.operators`, the field's own list here) and the kind of value
// control (`useRuleValue`'s `state.editor`: `text`, `number`, `date`, `checkbox`, `select`, or
// `none` for a null check). The app maps each kind to its own control: an input of that type, a
// switch, a select of the field's options (option groups included).
const model = createQueryBuilderModel(TYPED_QUERY, { fields: TYPED_FIELDS });
</script>

<template>
    <QueryBuilder.Root :model="model" :class="styles.root">
        <QueryBuilder.Group aria-label="Query" :class="styles.group">
            <div :class="styles.header">
                <QueryBuilder.Combinator v-slot="{ combinator }" :class="styles.combinator">{{ COMBINATOR_LABELS[combinator] }}</QueryBuilder.Combinator>
                <AddRule />
            </div>
            <!-- stable: the slot is called again only for a new child -->
            <QueryBuilder.Rules v-slot="{ child }" :class="styles.rules">
                <RuleRow :node-id="child.id" />
            </QueryBuilder.Rules>
            <QueryBuilder.Empty :class="styles.emptyState">
                <EmptyState />
            </QueryBuilder.Empty>
        </QueryBuilder.Group>
    </QueryBuilder.Root>
</template>
