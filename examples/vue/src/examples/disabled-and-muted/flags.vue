<script setup lang="ts">
import { Badge } from "#/components/atoms/badge";

// What a node is, in words: locked (itself or by a group above it), muted.
defineProps<{ muted: boolean; disabled: boolean }>();
</script>

<template>
    <Badge v-if="disabled" variant="outline">Locked</Badge>
    <Badge v-if="muted" variant="outline">Muted</Badge>
</template>
