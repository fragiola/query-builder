<script setup lang="ts">
import {
    type Announcement,
    createQueryBuilderModel,
    QueryBuilder,
} from "@fragiola/query-builder-vue";
import { ref } from "vue";
import { announcementText } from "../_kit/announce";
import { FIELDS } from "../_kit/fields";
import { NESTED } from "../_kit/queries";
import GroupBlock from "./group-block.vue";
import { HELP_ID } from "./help";
import * as styles from "./styles";

// The structure is one tab stop: every rule and group has a `QueryBuilder.Handle`, and the engine
// keeps a roving focus over them (one handle is `tabindex="0"`, the others `-1`). The arrows,
// Home and End move it; after an add the new node's handle has the focus, after a removal the
// next sibling's. The engine says what happened as data (`@announce`); the words are the app's
// (`_kit/announce.ts`), in a live region of its own.
const model = createQueryBuilderModel(NESTED, { fields: FIELDS });
const message = ref("");
function announce(announcement: Announcement) {
    const text = announcementText(model, announcement);
    if (text) message.value = text;
}
</script>

<template>
    <QueryBuilder.Root :model="model" :class="styles.root" @announce="announce">
        <GroupBlock />
        <div :class="styles.footer">
            <p :id="HELP_ID" :class="styles.help">Tab to the query's handles, then: <kbd>↑</kbd> <kbd>↓</kbd> previous and next, <kbd>Home</kbd> <kbd>End</kbd> first and last, <kbd>←</kbd> the parent group, <kbd>→</kbd> into a group. Tab again goes on to the controls.</p>
            <p role="status" data-testid="announcer" :class="styles.announcer">{{ message }}</p>
        </div>
    </QueryBuilder.Root>
</template>
