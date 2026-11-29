<script setup lang="ts">
import {
    QueryBuilder,
    useQueryBuilder,
    useRule,
} from "@fragiola/query-builder-vue";
import { X } from "@lucide/vue";
import { Clickable } from "#/components/atoms/clickable";
import FieldSelect from "./field-select.vue";
import Flags from "./flags.vue";
import LockToggle from "./lock-toggle.vue";
import MuteToggle from "./mute-toggle.vue";
import OperatorSelect from "./operator-select.vue";
import * as styles from "./styles";
import ValueEditor from "./value-editor.vue";

const props = defineProps<{ nodeId: string }>();
const { model } = useQueryBuilder();
const { state } = useRule(() => props.nodeId);
</script>

<template>
    <QueryBuilder.Rule :node-id="props.nodeId" :class="styles.rule">
        <FieldSelect />
        <OperatorSelect />
        <ValueEditor />
        <Flags :muted="state.muted" :disabled="state.disabled" />
        <span :class="styles.spacer" />
        <LockToggle :node-id="props.nodeId" label="Lock rule" />
        <MuteToggle :node-id="props.nodeId" label="Mute rule" />
        <Clickable.Button variant="icon" shape="square" size="sm" aria-label="Remove rule" :disabled="state.disabled"
            @click="model.run('node.remove', { nodeId: props.nodeId })">
            <X aria-hidden="true" />
        </Clickable.Button>
    </QueryBuilder.Rule>
</template>
