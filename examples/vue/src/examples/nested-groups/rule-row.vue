<script setup lang="ts">
import { QueryBuilder, useQueryBuilder } from "@fragiola/query-builder-vue";
import { Brackets, X } from "@lucide/vue";
import { Clickable } from "#/components/atoms/clickable";
import FieldSelect from "./field-select.vue";
import OperatorSelect from "./operator-select.vue";
import * as styles from "./styles";
import ValueEditor from "./value-editor.vue";

const props = defineProps<{ nodeId: string }>();
const { model } = useQueryBuilder();
</script>

<template>
    <QueryBuilder.Rule :node-id="props.nodeId" :class="styles.rule">
        <FieldSelect />
        <OperatorSelect />
        <ValueEditor />
        <Clickable.Button variant="icon" shape="square" size="sm" aria-label="Wrap in a group"
            @click="model.run('node.group', { nodeId: props.nodeId })">
            <Brackets aria-hidden="true" />
        </Clickable.Button>
        <Clickable.Button variant="icon" shape="square" size="sm" aria-label="Remove rule"
            @click="model.run('node.remove', { nodeId: props.nodeId })">
            <X aria-hidden="true" />
        </Clickable.Button>
    </QueryBuilder.Rule>
</template>
