<script setup lang="ts">
import {
    createQueryBuilderModel,
    QueryBuilder,
    type QueryDocumentJson,
} from "@fragiola/query-builder-vue";
import {
    type ComponentPublicInstance,
    computed,
    onScopeDispose,
    shallowRef,
    useTemplateRef,
    watch,
} from "vue";
import { FIELDS } from "../_kit/fields";
import { SIMPLE } from "../_kit/queries";
import { UndoHistory } from "../_kit/undo";
import { type FocusTarget, focusTarget, restoreFocus } from "./focus";
import GroupBlock from "./group-block.vue";
import HistoryBar from "./history-bar.vue";
import * as styles from "./styles";

// Undo and redo as app code over the command bus (`_kit/undo.ts`): every commit is a step, the
// keystrokes typed in one value one step. The model has no command that replaces its query, so an
// undo loads the kept document into a new model; the app renders the history's current model, and
// `Root` takes the new one (its nodes keep their ids, so the focus goes back to the same control).
const create = (document: QueryDocumentJson) =>
    createQueryBuilderModel(document, { fields: FIELDS });
const history = new UndoHistory(create(SIMPLE), (document) => create(document));

// only the model: the buttons and the steps read the rest themselves, so typing renders them and
// the edited control, not the whole query builder (a shallow ref: the model stays out of Vue's
// deep reactivity)
const snapshot = shallowRef(history.getSnapshot());
onScopeDispose(
    history.subscribe(() => {
        snapshot.value = history.getSnapshot();
    }),
);
const model = computed(() => snapshot.value.model);

// a template ref on a part is its component: `$el` is its element
const root = useTemplateRef<ComponentPublicInstance>("root");
const element = () => (root.value?.$el as HTMLElement | undefined) ?? null;
let refocus: FocusTarget | null = null;

function step(direction: "undo" | "redo") {
    refocus = focusTarget(element());
    if (direction === "undo") history.undo();
    else history.redo();
}

// after an undo or a redo, back to the control that had the focus (else the example's root)
watch(
    model,
    () => {
        const target = refocus;
        refocus = null;
        if (target) restoreFocus(element(), target);
    },
    { flush: "post" },
);

function onKeyDown(event: KeyboardEvent) {
    if (event.isComposing || event.altKey) return;
    if (!(event.ctrlKey || event.metaKey)) return;
    const key = event.key.toLowerCase();
    const redo = (key === "z" && event.shiftKey) || key === "y";
    if (key !== "z" && !redo) return;
    // the browser's own undo of an input would edit around the model: the history decides
    event.preventDefault();
    step(redo ? "redo" : "undo");
}
</script>

<template>
    <QueryBuilder.Root ref="root" :model="model" tabindex="-1" :class="styles.root" @keydown="onKeyDown">
        <HistoryBar :history="history" @step="step" />
        <GroupBlock />
    </QueryBuilder.Root>
</template>
