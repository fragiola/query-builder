<script setup lang="ts">
import type { FieldOption } from "@fragiola/query-builder-vue";
import { computed } from "vue";
import { Checkbox } from "#/components/ui/checkbox";
import { Field } from "#/components/ui/field";
import { flatOptions, optionLabel } from "../_kit/fields";
import * as styles from "./styles";
import { listOf, type ValueControl } from "./value";

// `in` on a select field: a checkbox per option, the value the checked options' values.
const { control } = defineProps<{ control: ValueControl }>();
const { state, props, set } = control;
const chosen = computed(() => listOf(state.value.value));

function toggle(option: FieldOption, checked: boolean) {
    set(
        checked
            ? [...chosen.value, option.value]
            : chosen.value.filter((each) => each !== option.value),
    );
}
</script>

<template>
    <fieldset v-bind="props" aria-label="Values" :class="styles.choices">
        <Field.ChoiceRoot v-for="option in flatOptions(state.options)" :key="String(option.value)">
            <Checkbox.Root :disabled="props.disabled" :checked="chosen.includes(option.value)"
                @checked-change="(checked: boolean) => toggle(option, checked)">
                <Checkbox.Indicator />
            </Checkbox.Root>
            <Field.Label>{{ optionLabel(option) }}</Field.Label>
        </Field.ChoiceRoot>
    </fieldset>
</template>
