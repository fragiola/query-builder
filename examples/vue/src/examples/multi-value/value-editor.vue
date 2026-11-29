<script setup lang="ts">
import { useRuleValue } from "@fragiola/query-builder-vue";
import ValueBounds from "./value-bounds.vue";
import ValueChoices from "./value-choices.vue";
import ValueSingle from "./value-single.vue";
import ValueWords from "./value-words.vue";

// The control the value's arity and editor call for.
const control = useRuleValue();
const { state } = control;
</script>

<template>
    <template v-if="state.arity === 0" />
    <ValueBounds v-else-if="state.arity === 2" :control="control" />
    <ValueChoices v-else-if="state.arity === 'n' && state.editor === 'multiselect'" :control="control" />
    <ValueWords v-else-if="state.arity === 'n'" :control="control" />
    <ValueSingle v-else :control="control" />
</template>
