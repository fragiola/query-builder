<script setup lang="ts">
import {
    createQueryBuilderModel,
    QueryBuilder,
} from "@fragiola/query-builder-vue";
import { COMBINATOR_LABELS } from "../_kit/fields";
import AddRule from "./add-rule.vue";
import { CHECKED_FIELDS, CHECKED_QUERY, validateQuery } from "./data";
import EmptyState from "./empty-state.vue";
import GroupReasons from "./group-reasons.vue";
import QueryStatus from "./query-status.vue";
import RuleRow from "./rule-row.vue";
import * as styles from "./styles";

// Validation is data, never a block (D4): the fields' validators and the query's `validator`
// return `{ valid, reasons }`, every edit goes through, and the model says what is wrong. An
// invalid rule carries `data-invalid` (its value control `aria-invalid`), its reasons are
// `get("validation-by", { nodeId })`, and `is("query-valid")` says whether the whole query is.
const model = createQueryBuilderModel(CHECKED_QUERY, {
    fields: CHECKED_FIELDS,
    validator: validateQuery,
});
</script>

<template>
    <QueryBuilder.Root :model="model" :class="styles.root">
        <QueryBuilder.Group aria-label="Query" :class="styles.group">
            <div :class="styles.header">
                <QueryBuilder.Combinator v-slot="{ combinator }" :class="styles.combinator">{{ COMBINATOR_LABELS[combinator] }}</QueryBuilder.Combinator>
                <AddRule />
                <span :class="styles.spacer" />
                <QueryStatus :model="model" />
            </div>
            <GroupReasons />
            <!-- the slot reads only its scope: called again only for a new child -->
            <QueryBuilder.Rules v-slot="{ child }" :class="styles.rules">
                <RuleRow :node-id="child.id" />
            </QueryBuilder.Rules>
            <QueryBuilder.Empty :class="styles.emptyState">
                <EmptyState />
            </QueryBuilder.Empty>
        </QueryBuilder.Group>
    </QueryBuilder.Root>
</template>
