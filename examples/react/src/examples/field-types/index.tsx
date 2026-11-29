"use client";

import {
    createQueryBuilderModel,
    type FieldOption,
    type FieldOptionGroup,
    QueryBuilder,
    type QueryBuilderChild,
    useQueryBuilder,
    useRuleField,
    useRuleOperator,
    useRuleValue,
} from "@fragiola/query-builder-react";
import { Plus, X } from "lucide-react";
import { useState } from "react";
import { Badge } from "#/components/atoms/badge";
import { Clickable } from "#/components/atoms/clickable";
import { Input } from "#/components/atoms/fields";
import { Field } from "#/components/ui/field";
import { Select } from "#/components/ui/select";
import { Switch } from "#/components/ui/switch";
import {
    COMBINATOR_LABELS,
    fieldLabel,
    flatOptions,
    operatorLabel,
    optionLabel,
} from "../_kit/fields";
import { focusAdded } from "../_kit/focus";
import { DATATYPE_LABELS, TYPED_FIELDS, TYPED_QUERY } from "./data";
import * as styles from "./styles";

// One field of each datatype. A field's `datatype` decides what the package offers its rule: the
// operators (`useRuleOperator`'s `state.operators`, the field's own list here) and the kind of value
// control (`useRuleValue`'s `state.editor`: `text`, `number`, `date`, `checkbox`, `select`, or
// `none` for a null check). The app maps each kind to its own control: an input of that type, a
// switch, a select of the field's options (option groups included).
export default function FieldTypes() {
    const [model] = useState(() =>
        createQueryBuilderModel(TYPED_QUERY, { fields: TYPED_FIELDS }),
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

// Stable: called again only for a new child.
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
            <Datatype />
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

const FIELD_ITEMS = TYPED_FIELDS.map((field) => ({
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
                        {fieldLabel(TYPED_FIELDS, name)}
                    </Select.Item>
                ))}
            </Select.Content>
        </Select.Root>
    );
}

/** The rule's field's datatype, from the app's own config: it re-renders when the field changes. */
function Datatype() {
    const { state } = useRuleField();
    const datatype =
        TYPED_FIELDS.find((field) => field.name === state.field)?.datatype ??
        "text";
    return (
        <Badge variant="outline" data-testid="datatype">
            {DATATYPE_LABELS[datatype]}
        </Badge>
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

/** The value control `state.editor` calls for. */
function ValueEditor() {
    const { state, props, set } = useRuleValue();
    switch (state.editor) {
        case "none":
            // a null check ("is empty") takes no value
            return null;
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
                    onValueChange={(value) =>
                        value !== null && set(optionValue(options, value))
                    }
                >
                    <Select.Trigger
                        {...props}
                        aria-label="Value"
                        className={styles.select}
                    >
                        <Select.Value />
                    </Select.Trigger>
                    <Select.Content>
                        {state.options.map((entry, index) =>
                            isGroup(entry) ? (
                                <Select.Group
                                    // biome-ignore lint/suspicious/noArrayIndexKey: the config's groups keep their order
                                    key={index}
                                >
                                    <Select.Label>
                                        {String(entry.label)}
                                    </Select.Label>
                                    {entry.options.map(renderOption)}
                                </Select.Group>
                            ) : (
                                renderOption(entry)
                            ),
                        )}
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
}

function renderOption(option: FieldOption) {
    return (
        <Select.Item key={String(option.value)} value={String(option.value)}>
            {optionLabel(option)}
        </Select.Item>
    );
}

const isGroup = (
    entry: FieldOption | FieldOptionGroup,
): entry is FieldOptionGroup => Array.isArray(entry.options);

/** A select gives text: the option's own value (a number or a boolean stays one). */
const optionValue = (options: readonly FieldOption[], text: string) =>
    options.find((option) => String(option.value) === text)?.value ?? text;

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
