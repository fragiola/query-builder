<script setup lang="ts">
import {
    type Announcement,
    createQueryBuilderModel,
    QueryBuilder,
} from "@fragiola/query-builder-vue";
import { dragAndDrop } from "@fragiola/query-builder-vue/drag-and-drop";
import { ref } from "vue";
import { announcementText } from "../_kit/announce";
import { FIELDS } from "../_kit/fields";
import { NESTED } from "../_kit/queries";
import GroupBlock from "./group-block.vue";
import { HELP_ID } from "./help";
import * as styles from "./styles";

// A feature, installed once on the root: `dragAndDrop()` makes every `QueryBuilder.Handle` a drag
// handle, for the pointer and the keyboard (Space grabs, the arrows move, Enter drops, Escape
// cancels). While a drag targets a node, its `DropIndicator` renders with `data-position`
// (`before`, `after`, `inside`) for the styles; the dragged node's parts carry `data-dragging`.
// Nothing changes in the model until the drop, which is one `node.move`.
const FEATURES = [dragAndDrop()];

const model = createQueryBuilderModel(NESTED, { fields: FIELDS });
const message = ref("");
function announce(announcement: Announcement) {
    const text = announcementText(model, announcement);
    if (text) message.value = text;
}
</script>

<template>
    <QueryBuilder.Root :model="model" :features="FEATURES" :class="styles.root" @announce="announce">
        <GroupBlock />
        <div :class="styles.footer">
            <p :id="HELP_ID" :class="styles.help">Drag a handle, or focus it and press <kbd>Space</kbd> to grab, <kbd>↑</kbd> <kbd>↓</kbd> to move, <kbd>Enter</kbd> to drop, <kbd>Escape</kbd> to cancel.</p>
            <p role="status" data-testid="announcer" :class="styles.announcer">{{ message }}</p>
        </div>
    </QueryBuilder.Root>
</template>
