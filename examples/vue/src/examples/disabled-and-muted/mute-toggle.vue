<script setup lang="ts">
import { Volume2, VolumeX } from "@lucide/vue";
import { Clickable } from "#/components/atoms/clickable";
import * as styles from "./styles";
import { useFlag } from "./use-flag";

const props = defineProps<{ nodeId: string; label: string }>();
const { on, allowed, model } = useFlag(() => props.nodeId, "muted");
</script>

<template>
    <Clickable.Button variant="icon" shape="square" size="sm" :aria-label="label" :aria-pressed="on"
        :disabled="!allowed" :class="styles.toggle"
        @click="model.run('node.set-muted', { nodeId: props.nodeId, muted: !on })">
        <VolumeX v-if="on" aria-hidden="true" />
        <Volume2 v-else aria-hidden="true" />
    </Clickable.Button>
</template>
