<script setup lang="ts">
import { QueryBuilder, useQueryBuilder } from "@fragiola/query-builder-vue";
import { X } from "@lucide/vue";
import { useId } from "vue";
import { Clickable } from "#/components/atoms/clickable";
import FieldSelect from "./field-select.vue";
import OperatorSelect from "./operator-select.vue";
import RuleReasons from "./rule-reasons.vue";
import * as styles from "./styles";
import ValueEditor from "./value-editor.vue";

const props = defineProps<{ nodeId: string }>();
const { model } = useQueryBuilder();
// the reasons describe the value control
const reasonsId = useId();
</script>

<template>
    <QueryBuilder.Rule :node-id="props.nodeId" :class="styles.rule">
        <FieldSelect />
        <OperatorSelect />
        <ValueEditor :described-by="reasonsId" />
        <Clickable.Button variant="icon" shape="square" size="sm" aria-label="Remove rule"
            @click="model.run('node.remove', { nodeId: props.nodeId })">
            <X aria-hidden="true" />
        </Clickable.Button>
        <RuleReasons :id="reasonsId" />
    </QueryBuilder.Rule>
</template>
