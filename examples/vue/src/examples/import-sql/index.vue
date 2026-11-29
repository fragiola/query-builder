<script setup lang="ts">
import {
    createQueryBuilderModel,
    QueryBuilder,
} from "@fragiola/query-builder-vue";
import { Upload } from "@lucide/vue";
import { ref, shallowRef } from "vue";
import { Clickable } from "#/components/atoms/clickable";
import { Textarea } from "#/components/atoms/fields";
import { Field } from "#/components/ui/field";
import { SIMPLE } from "../_kit/queries";
import GroupBlock from "./group-block.vue";
import { loadSql, OPTIONS, type Outcome, SAMPLE } from "./load-sql";
import * as styles from "./styles";

// A SQL WHERE clause read into a query. `parseSql(text)` gives `{ query, issues }`: a document
// (`{ version: 1, query }`, no ids: the model makes them) or the issues that stopped it, each with
// its offset in the text, never a throw. The model is the app's: loading creates a new one from
// the document, and the same `Root` renders it (a new model identity is a new query builder). The
// model sits in a shallow ref: never in Vue's deep reactivity.
const model = shallowRef(createQueryBuilderModel(SIMPLE, OPTIONS));
const text = ref(SAMPLE);
const outcome = shallowRef<Outcome>({ issues: [] });

function load() {
    const next = loadSql(text.value);
    outcome.value = next;
    if (next.model) model.value = next.model;
}
</script>

<template>
    <QueryBuilder.Root :model="model" :class="styles.root">
        <form aria-label="Import SQL" :class="styles.form" @submit.prevent="load">
            <Field.Root>
                <Field.Label>SQL WHERE clause</Field.Label>
                <Field.Row>
                    <Field.Body>
                        <Textarea v-model="text" :rows="3" spellcheck="false" :class="styles.textarea" />
                    </Field.Body>
                </Field.Row>
            </Field.Root>
            <div :class="styles.actions">
                <Clickable.Button type="submit" size="sm">
                    <Upload aria-hidden="true" />
                    Load
                </Clickable.Button>
                <p role="status" :class="styles.status">{{ outcome.model ? `Loaded ${outcome.loaded}.` : "" }}</p>
            </div>
            <div v-if="outcome.issues.length > 0" role="alert" :class="styles.issues">
                <p :class="styles.issuesTitle">Not loaded:</p>
                <ul data-testid="issues" :class="styles.list">
                    <li v-for="issue in outcome.issues" :key="`${issue.at}:${issue.message}`">{{ issue.message }}<template v-if="typeof issue.at === 'number'">, at character {{ issue.at + 1 }}: <code :class="styles.excerpt">{{ text.slice(issue.at, issue.at + 16) || "the end" }}</code></template><template v-else-if="issue.at">, at {{ issue.at }}</template></li>
                </ul>
            </div>
        </form>
        <GroupBlock />
    </QueryBuilder.Root>
</template>
