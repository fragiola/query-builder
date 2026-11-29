<script setup lang="ts">
import { Redo2, Undo2 } from "@lucide/vue";
import { computed, onScopeDispose, shallowRef } from "vue";
import { Clickable } from "#/components/atoms/clickable";
import type { UndoHistory } from "../_kit/undo";
import * as styles from "./styles";

// The Undo and Redo buttons and the steps undo goes back through, latest first.
const props = defineProps<{ history: UndoHistory }>();
const emit = defineEmits<{ step: [direction: "undo" | "redo"] }>();

const snapshot = shallowRef(props.history.getSnapshot());
onScopeDispose(
    props.history.subscribe(() => {
        snapshot.value = props.history.getSnapshot();
    }),
);
const steps = computed(() => [...snapshot.value.undoSteps].reverse());

/** What each command is called in the steps list: the names are the package's, the words the app's. */
const STEP_LABELS: Readonly<Record<string, string>> = {
    "rule.add": "Add a rule",
    "group.add": "Add a group",
    "node.remove": "Remove",
    "rule.set-field": "Change a field",
    "rule.set-operator": "Change an operator",
    "rule.set-value": "Edit a value",
    "group.set-combinator": "Switch AND / OR",
    "group.set-not": "Toggle NOT",
};
</script>

<template>
    <div :class="styles.bar">
        <div :class="styles.buttons">
            <Clickable.Button variant="outline" size="sm" :disabled="!snapshot.canUndo"
                aria-keyshortcuts="Control+Z Meta+Z" @click="emit('step', 'undo')">
                <Undo2 aria-hidden="true" />
                Undo
            </Clickable.Button>
            <Clickable.Button variant="outline" size="sm" :disabled="!snapshot.canRedo"
                aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z Control+Y" @click="emit('step', 'redo')">
                <Redo2 aria-hidden="true" />
                Redo
            </Clickable.Button>
        </div>
        <ol aria-label="Undo steps" data-testid="steps" :class="styles.steps">
            <li v-if="steps.length === 0" :class="styles.empty">No changes yet</li>
            <template v-else>
                <!-- a step's place is its identity -->
                <li v-for="(command, at) in steps" :key="at" :class="styles.step">{{ STEP_LABELS[command] ?? command }}</li>
            </template>
        </ol>
    </div>
</template>
