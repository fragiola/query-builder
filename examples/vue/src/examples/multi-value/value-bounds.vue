<script setup lang="ts">
import type { JsonValue } from "@fragiola/query-builder-vue";
import { computed } from "vue";
import { Input } from "#/components/atoms/fields";
import { Field } from "#/components/ui/field";
import * as styles from "./styles";
import { listOf, typed, type ValueControl } from "./value";

// `between`: two inputs, the value `[from, to]`.
const { control } = defineProps<{ control: ValueControl }>();
const { state, props, set } = control;
const bounds = computed(() => {
    const [from, to] = listOf(state.value.value);
    return [from, to] as const;
});

function edit(at: 0 | 1, event: Event) {
    const [from, to] = bounds.value;
    const next: JsonValue[] = [from ?? "", to ?? ""];
    next[at] = typed(state.value, (event.target as HTMLInputElement).value);
    set(next);
}
</script>

<template>
    <Field.Root :class="styles.bound">
        <Field.Row>
            <Field.Body>
                <Input v-bind="props" aria-label="From" :type="state.editor" :value="String(bounds[0] ?? '')"
                    @input="(event: Event) => edit(0, event)" />
            </Field.Body>
        </Field.Row>
    </Field.Root>
    <span aria-hidden="true" :class="styles.and">and</span>
    <Field.Root :class="styles.bound">
        <Field.Row>
            <Field.Body>
                <Input v-bind="props" aria-label="To" :type="state.editor" :value="String(bounds[1] ?? '')"
                    @input="(event: Event) => edit(1, event)" />
            </Field.Body>
        </Field.Row>
    </Field.Root>
</template>
