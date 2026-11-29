<script setup lang="ts">
import {
    createQueryBuilderModel,
    QueryBuilder,
} from "@fragiola/query-builder-vue";
import { COMBINATOR_LABELS } from "../_kit/fields";
import AddRule from "./add-rule.vue";
import { LIST_FIELDS, LIST_QUERY } from "./data";
import EmptyState from "./empty-state.vue";
import RuleRow from "./rule-row.vue";
import * as styles from "./styles";
import ValuesView from "./values-view.vue";

// Operators that take more than one value hold an array (D1), never a joined string: `between`
// and `notBetween` two bounds, `in` and `notIn` a list. `useRuleValue` says how many
// (`state.arity`: 1, 2 or "n") and the app picks the control: two inputs for the bounds, a
// checkbox per option for a select's list (`state.editor` is `multiselect`), chips for a list of
// typed words or numbers. Changing the operator gives the rule a value of the new shape.
const model = createQueryBuilderModel(LIST_QUERY, { fields: LIST_FIELDS });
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
        <ValuesView :model="model" />
    </QueryBuilder.Root>
</template>
