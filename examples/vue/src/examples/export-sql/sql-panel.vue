<script setup lang="ts">
import { useQueryBuilder } from "@fragiola/query-builder-vue";
import {
    formatSql,
    type SqlDialect,
} from "@fragiola/query-builder-vue/format/sql";
import { computed, onScopeDispose, ref, shallowRef, useId } from "vue";
import { Select } from "#/components/ui/select";
import { Switch } from "#/components/ui/switch";
import { FIELDS } from "../_kit/fields";
import * as styles from "./styles";

// The SQL of the current query. It subscribes to the model itself: `get("query")` keeps its
// identity until a commit changes the query, so this panel (and the edited control) is all that
// renders again while typing. The query goes in a shallow ref: never into Vue's deep reactivity.
const { model } = useQueryBuilder();
const query = shallowRef(model.get("query"));
onScopeDispose(
    model.subscribe(() => {
        query.value = model.get("query");
    }),
);

const DIALECTS: readonly { value: SqlDialect; label: string }[] = [
    { value: "ansi", label: "ANSI SQL" },
    { value: "postgres", label: "PostgreSQL" },
    { value: "mysql", label: "MySQL" },
    { value: "sqlite", label: "SQLite" },
    { value: "mssql", label: "SQL Server" },
];

const dialect = ref<SqlDialect>("postgres");
const inline = ref(false);
const result = computed(() =>
    formatSql(query.value, {
        fields: FIELDS,
        dialect: dialect.value,
        inline: inline.value,
    }),
);
const ids = { sql: useId(), params: useId(), inline: useId() };

function pick(value: unknown) {
    const picked = DIALECTS.find((each) => each.value === value);
    if (picked) dialect.value = picked.value;
}
</script>

<template>
    <div :class="styles.panel">
        <div :class="styles.toolbar">
            <Select.Root :items="DIALECTS" :model-value="dialect" @update:model-value="pick">
                <Select.Trigger aria-label="Dialect" :class="styles.select">
                    <Select.Value />
                </Select.Trigger>
                <Select.Content>
                    <Select.Item v-for="each in DIALECTS" :key="each.value" :value="each.value">{{ each.label }}</Select.Item>
                </Select.Content>
            </Select.Root>
            <span :class="styles.choice">
                <Switch.Root :aria-labelledby="ids.inline" :checked="inline"
                    @checked-change="(checked: boolean) => (inline = checked)">
                    <Switch.Thumb />
                </Switch.Root>
                <span :id="ids.inline">Inline values</span>
            </span>
        </div>
        <section :aria-labelledby="ids.sql" :class="styles.output">
            <span :id="ids.sql" :class="styles.caption">SQL</span>
            <!-- a scrolling block takes the keyboard -->
            <pre tabindex="0" data-testid="sql" :class="styles.code">{{ result.sql || "(no condition: every row)" }}</pre>
        </section>
        <section :aria-labelledby="ids.params" :class="styles.output">
            <span :id="ids.params" :class="styles.caption">Parameters</span>
            <pre tabindex="0" data-testid="params" :class="styles.code">{{ JSON.stringify(result.params) }}</pre>
        </section>
        <p v-if="result.skipped.length > 0" data-testid="skipped" :class="styles.note">Left out: {{ result.skipped.map((each) => each.reason).join(", ") }}</p>
    </div>
</template>
