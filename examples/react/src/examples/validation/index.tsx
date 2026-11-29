"use client";

import {
    createQueryBuilderModel,
    QueryBuilder,
    type QueryBuilderChild,
    type QueryBuilderModel,
    useGroup,
    useQueryBuilder,
    useRule,
    useRuleField,
    useRuleOperator,
    useRuleValue,
} from "@fragiola/query-builder-react";
import { CircleAlert, CircleCheck, Plus, X } from "lucide-react";
import { useId, useState, useSyncExternalStore } from "react";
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
import {
    CHECKED_FIELDS,
    CHECKED_QUERY,
    reasonLabel,
    validateQuery,
} from "./data";
import * as styles from "./styles";

// Validation is data, never a block (D4): the fields' validators and the query's `validator`
// return `{ valid, reasons }`, every edit goes through, and the model says what is wrong. An
// invalid rule carries `data-invalid` (its value control `aria-invalid`), its reasons are
// `get("validation-by", { nodeId })`, and `is("query-valid")` says whether the whole query is.
export default function Validation() {
    const [model] = useState(() =>
        createQueryBuilderModel(CHECKED_QUERY, {
            fields: CHECKED_FIELDS,
            validator: validateQuery,
        }),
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
                    <span className={styles.spacer} />
                    <QueryStatus model={model} />
                </div>
                <GroupReasons />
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

/** Whether the whole query is valid, and how many nodes are not: read again after every commit. */
function QueryStatus({ model }: { model: QueryBuilderModel }) {
    const valid = useSyncExternalStore(model.subscribe, () =>
        model.is("query-valid"),
    );
    const problems = useSyncExternalStore(
        model.subscribe,
        () =>
            Object.values(model.get("validation")).filter((each) => !each.valid)
                .length,
    );
    return (
        <output data-testid="status">
            <Badge className={styles.status(valid)}>
                {valid ? (
                    <CircleCheck aria-hidden />
                ) : (
                    <CircleAlert aria-hidden />
                )}
                {valid
                    ? "Valid query"
                    : `Invalid query: ${problems} ${problems === 1 ? "problem" : "problems"}`}
            </Badge>
        </output>
    );
}

/** The root group's reasons (the query validator's: an empty group), shown while it is invalid. */
function GroupReasons() {
    const { model } = useQueryBuilder();
    const { state } = useGroup();
    const reasons = state.invalid
        ? (model.get("validation-by", { nodeId: state.nodeId })?.reasons ?? [])
        : [];
    return (
        <ul data-testid="group-reasons" className={styles.reasons}>
            {reasons.map((reason) => (
                <li key={String(reason)}>{reasonLabel(reason)}</li>
            ))}
        </ul>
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
    // the reasons describe the value control
    const reasonsId = useId();
    return (
        <QueryBuilder.Rule nodeId={nodeId} className={styles.rule}>
            <FieldSelect />
            <OperatorSelect />
            <ValueEditor describedBy={reasonsId} />
            <Clickable.Button
                variant="icon"
                shape="square"
                size="sm"
                aria-label="Remove rule"
                onClick={() => model.run("node.remove", { nodeId })}
            >
                <X aria-hidden />
            </Clickable.Button>
            <RuleReasons id={reasonsId} />
        </QueryBuilder.Rule>
    );
}

/**
 * The rule's reasons. `useRule` re-renders it when the rule turns valid or invalid; a rule's
 * reasons also follow its field, operator and value, so it reads those controls too (each
 * renders it again only when its own state changes), then reads the reasons from the model.
 */
function RuleReasons({ id }: { id: string }) {
    const { model } = useQueryBuilder();
    const { state } = useRule();
    useRuleField();
    useRuleOperator();
    useRuleValue();
    const reasons = state.invalid
        ? (model.get("validation-by", { nodeId: state.nodeId })?.reasons ?? [])
        : [];
    return (
        <ul id={id} data-testid="reasons" className={styles.reasons}>
            {reasons.map((reason) => (
                <li key={String(reason)}>{reasonLabel(reason)}</li>
            ))}
        </ul>
    );
}

const FIELD_ITEMS = CHECKED_FIELDS.map((field) => ({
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
                        {fieldLabel(CHECKED_FIELDS, name)}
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

/** The value control `state.editor` calls for; `aria-invalid` comes with `props`. */
function ValueEditor({ describedBy }: { describedBy: string }) {
    const { state, props, set } = useRuleValue();
    switch (state.editor) {
        case "none":
            return null;
        case "checkbox":
            return (
                <Switch.Root
                    {...props}
                    aria-label="Value"
                    aria-describedby={describedBy}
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
                        aria-describedby={describedBy}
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
                                aria-describedby={describedBy}
                                type={state.editor}
                                value={String(state.value ?? "")}
                                onChange={(event) => {
                                    const text = event.target.value;
                                    // a number input gives text: the model holds a number
                                    // (an emptied one stays "", which the validator reports)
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
