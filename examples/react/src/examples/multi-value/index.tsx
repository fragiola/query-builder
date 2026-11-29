"use client";

import {
    createQueryBuilderModel,
    type JsonValue,
    QueryBuilder,
    type QueryBuilderChild,
    type QueryBuilderModel,
    type RuleValueState,
    useQueryBuilder,
    useRuleField,
    useRuleOperator,
    useRuleValue,
} from "@fragiola/query-builder-react";
import { Plus, X } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { Clickable } from "#/components/atoms/clickable";
import { Input } from "#/components/atoms/fields";
import { Checkbox } from "#/components/ui/checkbox";
import { Field } from "#/components/ui/field";
import { Select } from "#/components/ui/select";
import {
    COMBINATOR_LABELS,
    fieldLabel,
    flatOptions,
    operatorLabel,
    optionLabel,
} from "../_kit/fields";
import { focusAdded } from "../_kit/focus";
import { LIST_FIELDS, LIST_QUERY } from "./data";
import * as styles from "./styles";

// Operators that take more than one value hold an array (D1), never a joined string: `between`
// and `notBetween` two bounds, `in` and `notIn` a list. `useRuleValue` says how many
// (`state.arity`: 1, 2 or "n") and the app picks the control: two inputs for the bounds, a
// checkbox per option for a select's list (`state.editor` is `multiselect`), chips for a list of
// typed words or numbers. Changing the operator gives the rule a value of the new shape.
export default function MultiValue() {
    const [model] = useState(() =>
        createQueryBuilderModel(LIST_QUERY, { fields: LIST_FIELDS }),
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
            <Values model={model} />
        </QueryBuilder.Root>
    );
}

// Stable: called again only for a new child.
function renderChild(child: QueryBuilderChild) {
    return <RuleRow nodeId={child.id} />;
}

/** Each rule's value as the document holds it, read again after every commit. */
function Values({ model }: { model: QueryBuilderModel }) {
    const query = useSyncExternalStore(model.subscribe, () =>
        model.get("query"),
    );
    return (
        <pre data-testid="values" className={styles.values}>
            {query.rules
                .map((node) =>
                    node.type === "rule"
                        ? `${node.field} ${node.operator} ${JSON.stringify(node.value)}`
                        : "",
                )
                .join("\n")}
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

const FIELD_ITEMS = LIST_FIELDS.map((field) => ({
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
                        {fieldLabel(LIST_FIELDS, name)}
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

type ValueControl = ReturnType<typeof useRuleValue>;

/** The control the value's arity and editor call for. */
function ValueEditor() {
    const control = useRuleValue();
    const { state } = control;
    if (state.arity === 0) return null;
    if (state.arity === 2) return <Bounds control={control} />;
    if (state.arity === "n") {
        return state.editor === "multiselect" ? (
            <Choices control={control} />
        ) : (
            <Words control={control} />
        );
    }
    return <Single control={control} />;
}

/** A typed value: a number input gives text, the model holds a number. */
const typed = (state: RuleValueState, text: string): JsonValue =>
    state.editor === "number" && text !== "" ? Number(text) : text;

const listOf = (value: JsonValue): JsonValue[] =>
    Array.isArray(value) ? value : [];

/** `between`: two inputs, the value `[from, to]`. */
function Bounds({ control }: { control: ValueControl }) {
    const { state, props, set } = control;
    const [from, to] = listOf(state.value);
    const bound = (label: string, value: JsonValue | undefined, at: 0 | 1) => (
        <Field.Root className={styles.bound}>
            <Field.Row>
                <Field.Body>
                    <Input
                        {...props}
                        aria-label={label}
                        type={state.editor}
                        value={String(value ?? "")}
                        onChange={(event) => {
                            const next: JsonValue[] = [from ?? "", to ?? ""];
                            next[at] = typed(state, event.target.value);
                            set(next);
                        }}
                    />
                </Field.Body>
            </Field.Row>
        </Field.Root>
    );
    return (
        <>
            {bound("From", from, 0)}
            <span aria-hidden className={styles.and}>
                and
            </span>
            {bound("To", to, 1)}
        </>
    );
}

/** `in` on a select field: a checkbox per option, the value the checked options' values. */
function Choices({ control }: { control: ValueControl }) {
    const { state, props, set } = control;
    const { disabled } = props;
    const chosen = listOf(state.value);
    return (
        <fieldset {...props} aria-label="Values" className={styles.choices}>
            {flatOptions(state.options).map((option) => (
                <Field.ChoiceRoot key={String(option.value)}>
                    <Checkbox.Root
                        disabled={disabled}
                        checked={chosen.includes(option.value)}
                        onCheckedChange={(checked) =>
                            set(
                                checked
                                    ? [...chosen, option.value]
                                    : chosen.filter(
                                          (each) => each !== option.value,
                                      ),
                            )
                        }
                    >
                        <Checkbox.Indicator />
                    </Checkbox.Root>
                    <Field.Label>{optionLabel(option)}</Field.Label>
                </Field.ChoiceRoot>
            ))}
        </fieldset>
    );
}

/** `in` on a text or number field: the values as chips, and an input that adds one. */
function Words({ control }: { control: ValueControl }) {
    const { state, props, set } = control;
    const { disabled } = props;
    const [draft, setDraft] = useState("");
    const words = listOf(state.value);
    const add = () => {
        const text = draft.trim();
        if (text === "") return;
        set([...words, typed(state, text)]);
        setDraft("");
    };
    return (
        <fieldset {...props} aria-label="Values" className={styles.words}>
            <ul aria-label="Chosen values" className={styles.chips}>
                {words.map((word, index) => (
                    <li
                        // biome-ignore lint/suspicious/noArrayIndexKey: a list may repeat a value
                        key={index}
                        className={styles.chip}
                    >
                        {String(word)}
                        <Clickable.Button
                            variant="icon"
                            shape="square"
                            size="sm"
                            disabled={disabled}
                            aria-label={`Remove ${String(word)}`}
                            onClick={() =>
                                set(words.filter((_, at) => at !== index))
                            }
                        >
                            <X aria-hidden />
                        </Clickable.Button>
                    </li>
                ))}
            </ul>
            <Field.Root className={styles.draft}>
                <Field.Row>
                    <Field.Body>
                        <Input
                            aria-label="New value"
                            type={state.editor === "number" ? "number" : "text"}
                            disabled={disabled}
                            value={draft}
                            onChange={(event) => setDraft(event.target.value)}
                            onKeyDown={(event) => {
                                if (event.key !== "Enter") return;
                                event.preventDefault();
                                add();
                            }}
                        />
                    </Field.Body>
                </Field.Row>
            </Field.Root>
            <Clickable.Button
                variant="icon"
                shape="square"
                size="sm"
                disabled={disabled}
                aria-label="Add value"
                onClick={add}
            >
                <Plus aria-hidden />
            </Clickable.Button>
        </fieldset>
    );
}

/** One value: an input of the editor's type, or a select of the field's options. */
function Single({ control }: { control: ValueControl }) {
    const { state, props, set } = control;
    if (state.editor === "select") {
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
                            set(typed(state, event.target.value))
                        }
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
