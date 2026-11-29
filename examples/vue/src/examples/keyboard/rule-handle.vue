<script setup lang="ts">
import { QueryBuilder, useRuleField } from "@fragiola/query-builder-vue";
import { CircleDot } from "@lucide/vue";
import { FIELDS, fieldLabel } from "../_kit/fields";
import { HELP_ID } from "./help";
import * as styles from "./styles";

// A rule's handle, named after its field: "Rule: Age".
const { state } = useRuleField();
</script>

<template>
    <QueryBuilder.Handle :aria-label="`Rule: ${fieldLabel(FIELDS, state.field)}`" :aria-describedby="HELP_ID"
        :class="styles.handle">
        <CircleDot aria-hidden="true" />
    </QueryBuilder.Handle>
</template>
