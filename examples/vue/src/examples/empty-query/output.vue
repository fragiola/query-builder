<script setup lang="ts">
import { useId } from "vue";
import * as styles from "./styles";

defineProps<{ id: string; label: string; text: string; skipped: number }>();
const caption = useId();
</script>

<template>
    <section :aria-labelledby="caption" :class="styles.output">
        <span :id="caption" :class="styles.caption">{{ label }}{{ skipped > 0 ? ` (${skipped} left out)` : "" }}</span>
        <!-- a scrolling block takes the keyboard -->
        <pre tabindex="0" :data-testid="id" :class="styles.code">{{ text }}</pre>
    </section>
</template>
