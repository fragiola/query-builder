<script setup lang="ts">
import {
    createQueryBuilderModel,
    QueryBuilder,
} from "@fragiola/query-builder-vue";
import { COMBINATOR_LABELS } from "../_kit/fields";
import AddRule from "./add-rule.vue";
import { ORDER_FIELDS, ORDER_QUERY } from "./data";
import EmptyState from "./empty-state.vue";
import RuleRow from "./rule-row.vue";
import SqlOutput from "./sql-output.vue";
import * as styles from "./styles";

// A rule compares its field with a value, or with another field. A field that allows both
// (`valueSources: ["value", "field"]`) gets a source control (`useRuleValueSource`, running
// `rule.set-value-source`); with the `field` source, the value is a field's name, and
// `useRuleValue` offers the field's `comparableFields` as its options (`state.editor` is
// `select`). The SQL below shows the difference: a parameter, or a column.
const model = createQueryBuilderModel(ORDER_QUERY, { fields: ORDER_FIELDS });
</script>

<template>
    <QueryBuilder.Root :model="model" :class="styles.root">
        <QueryBuilder.Group aria-label="Query" :class="styles.group">
            <div :class="styles.header">
                <QueryBuilder.Combinator v-slot="{ combinator }" :class="styles.combinator">{{ COMBINATOR_LABELS[combinator] }}</QueryBuilder.Combinator>
                <AddRule />
            </div>
            <!-- the slot reads only its scope: called again only for a new child -->
            <QueryBuilder.Rules v-slot="{ child }" :class="styles.rules">
                <RuleRow :node-id="child.id" />
            </QueryBuilder.Rules>
            <QueryBuilder.Empty :class="styles.emptyState">
                <EmptyState />
            </QueryBuilder.Empty>
        </QueryBuilder.Group>
        <SqlOutput :model="model" />
    </QueryBuilder.Root>
</template>
