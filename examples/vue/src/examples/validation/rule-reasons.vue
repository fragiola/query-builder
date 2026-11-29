<script setup lang="ts">
import {
    useQueryBuilder,
    useRule,
    useRuleField,
    useRuleOperator,
    useRuleValue,
} from "@fragiola/query-builder-vue";
import { computed } from "vue";
import { reasonLabel } from "./data";
import * as styles from "./styles";

// The rule's reasons. `useRule` changes when the rule turns valid or invalid; a rule's reasons
// also follow its field, operator and value, so it reads those controls too (each changes only
// when its own state does), then reads the reasons from the model.
defineProps<{ id: string }>();
const { model } = useQueryBuilder();
const { state } = useRule();
const field = useRuleField();
const operator = useRuleOperator();
const value = useRuleValue();
const reasons = computed(() => {
    field.state.value;
    operator.state.value;
    value.state.value;
    return state.value.invalid
        ? (model.get("validation-by", { nodeId: state.value.nodeId })
              ?.reasons ?? [])
        : [];
});
</script>

<template>
    <ul :id="id" data-testid="reasons" :class="styles.reasons">
        <li v-for="reason in reasons" :key="String(reason)">{{ reasonLabel(reason) }}</li>
    </ul>
</template>
