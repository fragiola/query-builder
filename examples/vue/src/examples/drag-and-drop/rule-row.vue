<script setup lang="ts">
import { QueryBuilder, useQueryBuilder } from "@fragiola/query-builder-vue";
import { DropIndicator } from "@fragiola/query-builder-vue/drag-and-drop";
import { X } from "@lucide/vue";
import { Clickable } from "#/components/atoms/clickable";
import FieldSelect from "./field-select.vue";
import OperatorSelect from "./operator-select.vue";
import RuleHandle from "./rule-handle.vue";
import * as styles from "./styles";
import ValueEditor from "./value-editor.vue";

const props = defineProps<{ nodeId: string }>();
const { model } = useQueryBuilder();
</script>

<template>
    <QueryBuilder.Rule :node-id="props.nodeId" :class="styles.rule">
        <RuleHandle />
        <FieldSelect />
        <OperatorSelect />
        <ValueEditor />
        <Clickable.Button variant="icon" shape="square" size="sm" aria-label="Remove rule"
            @click="model.run('node.remove', { nodeId: props.nodeId })">
            <X aria-hidden="true" />
        </Clickable.Button>
        <DropIndicator :class="styles.dropIndicator" />
    </QueryBuilder.Rule>
</template>
