<script setup lang="ts">
import { Lock, LockOpen } from "@lucide/vue";
import { Clickable } from "#/components/atoms/clickable";
import * as styles from "./styles";
import { useFlag } from "./use-flag";

const props = defineProps<{ nodeId: string; label: string }>();
const { on, allowed, model } = useFlag(() => props.nodeId, "disabled");
</script>

<template>
    <Clickable.Button variant="icon" shape="square" size="sm" :aria-label="label" :aria-pressed="on"
        :disabled="!allowed" :class="styles.toggle"
        @click="model.run('node.set-disabled', { nodeId: props.nodeId, disabled: !on })">
        <Lock v-if="on" aria-hidden="true" />
        <LockOpen v-else aria-hidden="true" />
    </Clickable.Button>
</template>
