"use client";

import {
    createQueryBuilderModel,
    QueryBuilder,
    type QueryBuilderChild,
    type QueryBuilderModel,
    useQueryBuilder,
    useRuleField,
    useRuleOperator,
    useRuleValue,
    useRuleValueSource,
    type ValueSource,
} from "@fragiola/query-builder-react";
import { formatSql } from "@fragiola/query-builder-react/format/sql";
import { Plus, X } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { Clickable } from "#/components/atoms/clickable";
import { Input } from "#/components/atoms/fields";
import { Field } from "#/components/ui/field";
import { SegmentedControl } from "#/components/ui/segmented-control";
import { Select } from "#/components/ui/select";
import {
    COMBINATOR_LABELS,
    fieldLabel,
    flatOptions,
    operatorLabel,
    optionLabel,
} from "../_kit/fields";
import { focusAdded } from "../_kit/focus";
import { ORDER_FIELDS, ORDER_QUERY } from "./data";
import * as styles from "./styles";

// A rule compares its field with a value, or with another field. A field that allows both
// (`valueSources: ["value", "field"]`) gets a source control (`useRuleValueSource`, running
// `rule.set-value-source`); with the `field` source, the value is a field's name, and
// `useRuleValue` offers the field's `comparableFields` as its options (`state.editor` is
// `select`). The SQL below shows the difference: a parameter, or a column.
export default function CompareFields() {
    const [model] = useState(() =>
        createQueryBuilderModel(ORDER_QUERY, { fields: ORDER_FIELDS }),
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
            <Sql model={model} />
        </QueryBuilder.Root>
    );
}

// Stable: called again only for a new child.
function renderChild(child: QueryBuilderChild) {
    return <RuleRow nodeId={child.id} />;
}

/**
 * The query as a SQL condition (values inline), written again after every commit. It reads the
 * root group, the same object until a commit changes it (a snapshot must be stable).
 */
function Sql({ model }: { model: QueryBuilderModel }) {
    const query = useSyncExternalStore(model.subscribe, () =>
        model.get("query"),
    );
    return (
        <pre data-testid="sql" className={styles.sql}>
            {formatSql(query, { fields: ORDER_FIELDS, inline: true }).sql}
        </pre>
    );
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
            <SourceControl />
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

const FIELD_ITEMS = ORDER_FIELDS.map((field) => ({
    value: field.name,
    label: field.label,
}));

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
                        {fieldLabel(ORDER_FIELDS, name)}
                    </Select.Item>
                ))}
            </Select.Content>
        </Select.Root>
    );
}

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

/** The value sources' labels: the names are the package's, the words are the app's. */
const SOURCE_LABELS: Readonly<Record<ValueSource, string>> = {
    value: "Value",
    field: "Field",
};

/** Where the value comes from, shown only for a field that allows more than one source. */
function SourceControl() {
    const { state, props, set } = useRuleValueSource();
    if (state.valueSources.length < 2) return null;
    return (
        <SegmentedControl.Root
            {...props}
            aria-label="Compare with"
            value={state.valueSource}
            onValueChange={(value) => value && set(value as ValueSource)}
        >
            {state.valueSources.map((source) => (
                <SegmentedControl.Item key={source} value={source}>
                    <SegmentedControl.ItemText>
                        {SOURCE_LABELS[source]}
                    </SegmentedControl.ItemText>
                </SegmentedControl.Item>
            ))}
        </SegmentedControl.Root>
    );
}

/** A select of the comparable fields for the `field` source, else the datatype's control. */
function ValueEditor() {
    const { state, props, set } = useRuleValue();
    if (state.editor === "none") return null;
    if (state.editor === "select") {
        const byField = state.valueSource === "field";
        // a comparable field is an option `{ value: name }`: its label is the app's
        const label = (value: string | number | boolean) =>
            byField
                ? fieldLabel(ORDER_FIELDS, String(value))
                : optionLabel(
                      flatOptions(state.options).find(
                          (option) => option.value === value,
                      ) ?? { value },
                  );
        const options = flatOptions(state.options);
        return (
            <Select.Root
                items={options.map((option) => ({
                    value: String(option.value),
                    label: label(option.value),
                }))}
                value={String(state.value)}
                disabled={state.disabled}
                onValueChange={(value) => value !== null && set(value)}
            >
                <Select.Trigger
                    {...props}
                    aria-label={byField ? "Compared field" : "Value"}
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
                            {label(option.value)}
                        </Select.Item>
                    ))}
                </Select.Content>
            </Select.Root>
        );
    }
    return (
        <Field.Root className={styles.value}>
            <Field.Row>
                <Field.Body>
                    <Input
                        {...props}
                        aria-label="Value"
                        type={
                            state.editor === "checkbox" ? "text" : state.editor
                        }
                        value={String(state.value ?? "")}
                        onChange={(event) => {
                            const text = event.target.value;
                            // a number input gives text: the model holds a number
                            set(
                                state.editor === "number" && text !== ""
                                    ? Number(text)
                                    : text,
                            );
                        }}
                    />
                </Field.Body>
            </Field.Row>
        </Field.Root>
    );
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
