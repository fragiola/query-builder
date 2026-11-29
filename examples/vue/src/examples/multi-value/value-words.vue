<script setup lang="ts">
import { Plus, X } from "@lucide/vue";
import { computed, ref } from "vue";
import { Clickable } from "#/components/atoms/clickable";
import { Input } from "#/components/atoms/fields";
import { Field } from "#/components/ui/field";
import * as styles from "./styles";
import { listOf, typed, type ValueControl } from "./value";

// `in` on a text or number field: the values as chips, and an input that adds one.
const { control } = defineProps<{ control: ValueControl }>();
const { state, props, set } = control;
const draft = ref("");
const words = computed(() => listOf(state.value.value));

function add() {
    const text = draft.value.trim();
    if (text === "") return;
    set([...words.value, typed(state.value, text)]);
    draft.value = "";
}

function onKeydown(event: KeyboardEvent) {
    if (event.key !== "Enter") return;
    event.preventDefault();
    add();
}
</script>

<template>
    <fieldset v-bind="props" aria-label="Values" :class="styles.words">
        <ul aria-label="Chosen values" :class="styles.chips">
            <!-- a list may repeat a value: its place is its key -->
            <li v-for="(word, index) in words" :key="index" :class="styles.chip">{{ String(word) }}<Clickable.Button
                    variant="icon" shape="square" size="sm" :disabled="props.disabled"
                    :aria-label="`Remove ${String(word)}`" @click="set(words.filter((_, at) => at !== index))">
                    <X aria-hidden="true" />
                </Clickable.Button></li>
        </ul>
        <Field.Root :class="styles.draft">
            <Field.Row>
                <Field.Body>
                    <Input v-model="draft" aria-label="New value" :type="state.editor === 'number' ? 'number' : 'text'"
                        :disabled="props.disabled" @keydown="onKeydown" />
                </Field.Body>
            </Field.Row>
        </Field.Root>
        <Clickable.Button variant="icon" shape="square" size="sm" :disabled="props.disabled" aria-label="Add value"
            @click="add">
            <Plus aria-hidden="true" />
        </Clickable.Button>
    </fieldset>
</template>
