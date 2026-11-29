"use client";

import {
    createQueryBuilderModel,
    QueryBuilder,
    type QueryBuilderChild,
    useGroup,
    useQueryBuilder,
    useRuleField,
    useRuleOperator,
    useRuleValue,
} from "@fragiola/query-builder-react";
import { Brackets, FolderPlus, Plus, Ungroup, X } from "lucide-react";
import { useState } from "react";
import { Clickable } from "#/components/atoms/clickable";
import { Input } from "#/components/atoms/fields";
import { Field } from "#/components/ui/field";
import { Select } from "#/components/ui/select";
import { Switch } from "#/components/ui/switch";
import {
    COMBINATOR_LABELS,
    FIELDS,
    fieldLabel,
    flatOptions,
    operatorLabel,
    optionLabel,
} from "../_kit/fields";
import { focusAdded } from "../_kit/focus";
import { NESTED } from "../_kit/queries";
import * as styles from "./styles";

// Groups inside groups. The recursion is yours: a group renders its `QueryBuilder.Rules`, whose
// children function renders a rule or, for a child group, the same `GroupBlock` again. Each group
// has its combinator (`QueryBuilder.Combinator`, a button that switches AND and OR) and its NOT
// (`QueryBuilder.Not`, a toggle); the branch lines are the item elements' styles.
export default function NestedGroups() {
    const [model] = useState(() =>
        createQueryBuilderModel(NESTED, { fields: FIELDS }),
    );
    return (
        <QueryBuilder.Root model={model} className={styles.root}>
            <GroupBlock />
        </QueryBuilder.Root>
    );
}

// Stable children function and item props: an edit calls no child again.
function renderChild(child: QueryBuilderChild) {
    return child.type === "group" ? (
        <GroupBlock nodeId={child.id} />
    ) : (
        <RuleRow nodeId={child.id} />
    );
}

const ITEM = { className: styles.item };

/** A group: its header, then its children with branch lines. Without `nodeId`, the root group. */
function GroupBlock({ nodeId }: { nodeId?: string }) {
    const { model } = useQueryBuilder();
    const { state } = useGroup(nodeId);
    const root = state.level === 1;
    return (
        <QueryBuilder.Group
            nodeId={nodeId}
            aria-label={root ? "Query" : `Group at level ${state.level}`}
            className={styles.group}
        >
            <div className={styles.header}>
                <QueryBuilder.Not className={styles.not}>NOT</QueryBuilder.Not>
                <QueryBuilder.Combinator
                    className={styles.combinator}
                    render={(props, combinator) => (
                        <button {...props}>
                            {COMBINATOR_LABELS[combinator.combinator]}
                        </button>
                    )}
                />
                <span className={styles.spacer} />
                <Clickable.Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                        model.run("rule.add", { groupId: state.nodeId })
                    }
                >
                    <Plus aria-hidden />
                    Rule
                </Clickable.Button>
                <Clickable.Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                        model.run("group.add", { groupId: state.nodeId })
                    }
                >
                    <FolderPlus aria-hidden />
                    Group
                </Clickable.Button>
                {root ? null : (
                    <>
                        <Clickable.Button
                            variant="icon"
                            shape="square"
                            size="sm"
                            aria-label="Ungroup"
                            onClick={() =>
                                model.run("group.ungroup", {
                                    groupId: state.nodeId,
                                })
                            }
                        >
                            <Ungroup aria-hidden />
                        </Clickable.Button>
                        <Clickable.Button
                            variant="icon"
                            shape="square"
                            size="sm"
                            aria-label="Remove group"
                            onClick={() =>
                                model.run("node.remove", {
                                    nodeId: state.nodeId,
                                })
                            }
                        >
                            <X aria-hidden />
                        </Clickable.Button>
                    </>
                )}
            </div>
            <QueryBuilder.Rules className={styles.rules} item={ITEM}>
                {renderChild}
            </QueryBuilder.Rules>
            <QueryBuilder.Empty
                className={root ? styles.emptyState : styles.emptyNested}
            >
                <EmptyState groupId={state.nodeId} root={root} />
            </QueryBuilder.Empty>
        </QueryBuilder.Group>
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
                aria-label="Wrap in a group"
                onClick={() => model.run("node.group", { nodeId })}
            >
                <Brackets aria-hidden />
            </Clickable.Button>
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

const FIELD_ITEMS = FIELDS.map((field) => ({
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
                        {fieldLabel(FIELDS, name)}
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

/** What an input's text is as a value: a number for a number field (an empty input stays text). */
function typed(editor: string, text: string) {
    const number = Number(text);
    return editor === "number" && text.trim() !== "" && Number.isFinite(number)
        ? number
        : text;
}

/** One input per value: a between's two bounds side by side, a list's values comma-free. */
function ValueEditor() {
    const { state, props, set } = useRuleValue();
    if (state.editor === "none") return null;
    if (state.editor === "checkbox") {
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
    }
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
    const values = Array.isArray(state.value) ? state.value : [state.value];
    return (
        <>
            {values.map((value, index) => (
                <Field.Root
                    // biome-ignore lint/suspicious/noArrayIndexKey: a bound's place is its identity
                    key={index}
                    className={styles.value}
                >
                    <Field.Row>
                        <Field.Body>
                            <Input
                                {...props}
                                aria-label={
                                    values.length > 1
                                        ? `Value ${index + 1}`
                                        : "Value"
                                }
                                type={
                                    state.editor === "multiselect"
                                        ? "text"
                                        : state.editor
                                }
                                value={String(value ?? "")}
                                onChange={(event) =>
                                    set(
                                        Array.isArray(state.value)
                                            ? state.value.map((each, at) =>
                                                  at === index
                                                      ? typed(
                                                            state.editor,
                                                            event.target.value,
                                                        )
                                                      : each,
                                              )
                                            : typed(
                                                  state.editor,
                                                  event.target.value,
                                              ),
                                    )
                                }
                            />
                        </Field.Body>
                    </Field.Row>
                </Field.Root>
            ))}
        </>
    );
}

/**
 * A group's empty state, inside `QueryBuilder.Empty` (shown only while the group has no
 * children): a message and the add actions. Its buttons go away with it, so the focus moves into
 * what they add (`focusAdded`: the new node's handle, else its first control).
 */
function EmptyState({ groupId, root }: { groupId: string; root: boolean }) {
    const { model } = useQueryBuilder();
    const add = (command: "rule.add" | "group.add", from: HTMLElement) => {
        const result = model.run(command, { groupId });
        if (result.ok) focusAdded(from, result.value.id);
    };
    return (
        <>
            <p className={styles.emptyText}>
                {root
                    ? "No rules yet: add a rule or a group to start the query."
                    : "No rules in this group yet."}
            </p>
            <div className={styles.emptyActions}>
                <Clickable.Button
                    variant="ghost"
                    size="sm"
                    onClick={(event) => add("rule.add", event.currentTarget)}
                >
                    <Plus aria-hidden />
                    Add rule
                </Clickable.Button>
                {root ? (
                    <Clickable.Button
                        variant="ghost"
                        size="sm"
                        onClick={(event) =>
                            add("group.add", event.currentTarget)
                        }
                    >
                        <FolderPlus aria-hidden />
                        Add group
                    </Clickable.Button>
                ) : null}
            </div>
        </>
    );
}
