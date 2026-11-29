"use client";

import {
    createQueryBuilderModel,
    QueryBuilder,
    type QueryBuilderChild,
    useQueryBuilder,
    useRuleField,
    useRuleOperator,
    useRuleValue,
} from "@fragiola/query-builder-react";
import { Plus, X } from "lucide-react";
import { useState } from "react";
import { Clickable } from "#/components/atoms/clickable";
import { Input } from "#/components/atoms/fields";
import { Field } from "#/components/ui/field";
import { Select } from "#/components/ui/select";
import { Switch } from "#/components/ui/switch";
import {
    COMBINATOR_LABELS,
    type DemoField,
    FIELDS,
    fieldLabel,
    flatOptions,
    operatorLabel,
    optionLabel,
} from "../_kit/fields";
import { focusAdded } from "../_kit/focus";
import { SIMPLE } from "../_kit/queries";
import * as styles from "./styles";

// A query you assemble yourself: the root group, its combinator, its rules. The package renders
// no control: each select and input is Fragiola UI's, wired by a part hook (`useRuleField`,
// `useRuleOperator`, `useRuleValue` give `{ state, props, set }`). Typing in a value re-renders
// that value's input only.
export default function Basic() {
    const [model] = useState(() =>
        createQueryBuilderModel(SIMPLE, { fields: BASIC_FIELDS }),
    );
    return (
        <QueryBuilder.Root model={model} className={styles.root}>
            <QueryBuilder.Group aria-label="Query" className={styles.group}>
                <div className={styles.header}>
                    <QueryBuilder.Combinator
                        className={styles.combinator}
                        render={(props, state) => (
                            <button {...props}>
                                {COMBINATOR_LABELS[state.combinator]}
                            </button>
                        )}
                    />
                    <AddRule />
                </div>
                <QueryBuilder.Rules className={styles.rules}>
                    {renderChild}
                </QueryBuilder.Rules>
                <QueryBuilder.Empty className={styles.emptyState}>
                    <EmptyState />
                </QueryBuilder.Empty>
            </QueryBuilder.Group>
        </QueryBuilder.Root>
    );
}

/** Fewer operators than the datatypes give: one value each (`multi-value` shows the others). */
const BASIC_FIELDS: readonly DemoField[] = FIELDS.map((field) => ({
    ...field,
    operators:
        field.datatype === "text"
            ? ["=", "!=", "contains", "startsWith"]
            : field.datatype === "number" || field.datatype === "date"
              ? ["=", "!=", "<", ">", ">="]
              : ["=", "!="],
}));

// The children function reads only its argument, so it lives outside the component: stable, it
// is called again only for a new child, never on a re-render of the app.
function renderChild(child: QueryBuilderChild) {
    return <RuleRow nodeId={child.id} />;
}

function AddRule() {
    const { model } = useQueryBuilder();
    return (
        <Clickable.Button
            variant="ghost"
            size="sm"
            onClick={() =>
                model.run("rule.add", { groupId: model.get("query").id })
            }
        >
            <Plus aria-hidden />
            Add rule
        </Clickable.Button>
    );
}

function RuleRow({ nodeId }: { nodeId: string }) {
    const { model } = useQueryBuilder();
    return (
        <QueryBuilder.Rule nodeId={nodeId} className={styles.rule}>
            <FieldSelect />
            <OperatorSelect />
            <ValueEditor />
            <Clickable.Button
                variant="icon"
                shape="square"
                size="sm"
                aria-label="Remove rule"
                onClick={() => model.run("node.remove", { nodeId })}
            >
                <X aria-hidden />
            </Clickable.Button>
        </QueryBuilder.Rule>
    );
}

function FieldSelect() {
    const { state, props, set } = useRuleField();
    return (
        <Select.Root
            items={FIELD_ITEMS}
            value={state.field}
            disabled={state.disabled}
            onValueChange={(value) => value && set(value)}
        >
            <Select.Trigger
                {...props}
                aria-label="Field"
                className={styles.select}
            >
                <Select.Value />
            </Select.Trigger>
            <Select.Content>
                {state.fields.map((name) => (
                    <Select.Item key={name} value={name}>
                        {fieldLabel(BASIC_FIELDS, name)}
                    </Select.Item>
                ))}
            </Select.Content>
        </Select.Root>
    );
}

const FIELD_ITEMS = BASIC_FIELDS.map((field) => ({
    value: field.name,
    label: field.label,
}));

function OperatorSelect() {
    const { state, props, set } = useRuleOperator();
    return (
        <Select.Root
            items={state.operators.map((operator) => ({
                value: operator,
                label: operatorLabel(operator),
            }))}
            value={state.operator}
            disabled={state.disabled}
            onValueChange={(value) => value && set(value)}
        >
            <Select.Trigger
                {...props}
                aria-label="Operator"
                className={styles.select}
            >
                <Select.Value />
            </Select.Trigger>
            <Select.Content>
                {state.operators.map((operator) => (
                    <Select.Item key={operator} value={operator}>
                        {operatorLabel(operator)}
                    </Select.Item>
                ))}
            </Select.Content>
        </Select.Root>
    );
}

/** What an input's text is as a value: a number for a number field (an empty input stays text). */
function typed(editor: string, text: string) {
    const number = Number(text);
    return editor === "number" && text.trim() !== "" && Number.isFinite(number)
        ? number
        : text;
}

/** The value control the field's datatype calls for (`state.editor`). */
function ValueEditor() {
    const { state, props, set } = useRuleValue();
    switch (state.editor) {
        case "checkbox":
            return (
                <Switch.Root
                    {...props}
                    aria-label="Value"
                    checked={state.value === true}
                    onCheckedChange={(checked) => set(checked)}
                >
                    <Switch.Thumb />
                </Switch.Root>
            );
        case "select": {
            const options = flatOptions(state.options);
            return (
                <Select.Root
                    items={options.map((option) => ({
                        value: String(option.value),
                        label: optionLabel(option),
                    }))}
                    value={String(state.value)}
                    disabled={state.disabled}
                    onValueChange={(value) => value !== null && set(value)}
                >
                    <Select.Trigger
                        {...props}
                        aria-label="Value"
                        className={styles.select}
                    >
                        <Select.Value />
                    </Select.Trigger>
                    <Select.Content>
                        {options.map((option) => (
                            <Select.Item
                                key={String(option.value)}
                                value={String(option.value)}
                            >
                                {optionLabel(option)}
                            </Select.Item>
                        ))}
                    </Select.Content>
                </Select.Root>
            );
        }
        default:
            return (
                <Field.Root className={styles.value}>
                    <Field.Row>
                        <Field.Body>
                            <Input
                                {...props}
                                aria-label="Value"
                                type={state.editor}
                                value={String(state.value ?? "")}
                                onChange={(event) =>
                                    set(typed(state.editor, event.target.value))
                                }
                            />
                        </Field.Body>
                    </Field.Row>
                </Field.Root>
            );
    }
}

/**
 * The query's empty state, inside `QueryBuilder.Empty` (shown only while the root has no rules): a
 * message and the add action. Its button goes away with it, so the focus moves into the new rule
 * (`focusAdded`: its first control).
 */
function EmptyState() {
    const { model } = useQueryBuilder();
    return (
        <>
            <p className={styles.emptyText}>
                No rules yet: add a rule to start the query.
            </p>
            <div className={styles.emptyActions}>
                <Clickable.Button
                    variant="ghost"
                    size="sm"
                    onClick={(event) => {
                        const from = event.currentTarget;
                        const result = model.run("rule.add", {
                            groupId: model.get("query").id,
                        });
                        if (result.ok) focusAdded(from, result.value.id);
                    }}
                >
                    <Plus aria-hidden />
                    Add rule
                </Clickable.Button>
            </div>
        </>
    );
}
