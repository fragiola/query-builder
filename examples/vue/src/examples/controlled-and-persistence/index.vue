<script setup lang="ts">
import {
    createQueryBuilderModel,
    QueryBuilder,
    type QueryDocumentJson,
} from "@fragiola/query-builder-vue";
import { RotateCcw } from "@lucide/vue";
import { nextTick, shallowRef, useTemplateRef, watch } from "vue";
import { Clickable } from "#/components/atoms/clickable";
import { FIELDS } from "../_kit/fields";
import { forgetQuery, persistQuery, restoreQuery } from "../_kit/persist";
import { SIMPLE } from "../_kit/queries";
import GroupBlock from "./group-block.vue";
import JsonView from "./json-view.vue";
import * as styles from "./styles";

// The model is the app's: there is no `query` prop to control. The app creates the model from the
// saved document (or its default), saves the document after every commit (`model.subscribe`, in
// `persistQuery`), and shows it as JSON. A reset forgets the saved document and creates a new model
// from the default: `Root` receives it, and the query builder starts again. The model sits in a
// shallow ref: Vue tracks which model it is, never what is inside it.
const STORAGE_KEY = "fragiola-query-builder:controlled-and-persistence";

const create = (json: QueryDocumentJson) =>
    createQueryBuilderModel(json, { fields: FIELDS });

const resetButton = useTemplateRef<{ $el: HTMLElement }>("reset-button");
const model = shallowRef(create(restoreQuery(STORAGE_KEY) ?? SIMPLE));
// every commit of this model is saved; a new model (the reset) is saved from then on
watch(
    model,
    (current, _, onCleanup) => onCleanup(persistQuery(STORAGE_KEY, current)),
    { immediate: true },
);

// a new model is a new query builder: Vue mounts what is inside `Root` again, this button too, so
// the focus goes back to the new one
async function reset(event: MouseEvent) {
    const focused = event.currentTarget === document.activeElement;
    forgetQuery(STORAGE_KEY);
    model.value = create(SIMPLE);
    await nextTick();
    if (focused) resetButton.value?.$el.focus();
}
</script>

<template>
    <QueryBuilder.Root :model="model" :class="styles.root">
        <div :class="styles.toolbar">
            <span :class="styles.hint">Saved in this browser on every change: reload the page to get it back.</span>
            <Clickable.Button ref="reset-button" variant="outline" size="sm" @click="reset">
                <RotateCcw aria-hidden="true" />
                Reset
            </Clickable.Button>
        </div>
        <GroupBlock />
        <JsonView />
    </QueryBuilder.Root>
</template>
