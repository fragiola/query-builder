"use client";

import {
    createQueryBuilderModel,
    QueryBuilder,
    type QueryBuilderChild,
    type QueryBuilderModel,
    QueryBuilderValidationError,
    type QueryNodeJson,
    useGroup,
    useQueryBuilder,
} from "@fragiola/query-builder-react";
import { parseSql } from "@fragiola/query-builder-react/parse/sql";
import { FolderPlus, Plus, Upload, X } from "lucide-react";
import { useState } from "react";
import { Clickable } from "#/components/atoms/clickable";
import { Textarea } from "#/components/atoms/fields";
import { Field } from "#/components/ui/field";
import { COMBINATOR_LABELS, FIELDS } from "../_kit/fields";
import { focusAdded } from "../_kit/focus";
import { SIMPLE } from "../_kit/queries";
import { FieldSelect, OperatorSelect, ValueEditor } from "./controls";
import * as styles from "./styles";

// A SQL WHERE clause read into a query. `parseSql(text)` gives `{ query, issues }`: a document
// (`{ version: 1, query }`, no ids: the model makes them) or the issues that stopped it, each with
// its offset in the text, never a throw. The model is the app's: loading creates a new one from
// the document, and the same `Root` renders it (a new model identity is a new query builder).
export default function ImportSql() {
    const [model, setModel] = useState(() =>
        createQueryBuilderModel(SIMPLE, OPTIONS),
    );
    const [text, setText] = useState(SAMPLE);
    const [outcome, setOutcome] = useState<Outcome>({ issues: [] });
    function load() {
        const next = loadSql(text);
        setOutcome(next);
        if (next.model) setModel(next.model);
    }
    return (
        <QueryBuilder.Root model={model} className={styles.root}>
            <form
                aria-label="Import SQL"
                className={styles.form}
                onSubmit={(event) => {
                    event.preventDefault();
                    load();
                }}
            >
                <Field.Root>
                    <Field.Label>SQL WHERE clause</Field.Label>
                    <Field.Row>
                        <Field.Body>
                            <Textarea
                                rows={3}
                                spellCheck={false}
                                value={text}
                                onChange={(event) =>
                                    setText(event.currentTarget.value)
                                }
                                className={styles.textarea}
                            />
                        </Field.Body>
                    </Field.Row>
                </Field.Root>
                <div className={styles.actions}>
                    <Clickable.Button type="submit" size="sm">
                        <Upload aria-hidden />
                        Load
                    </Clickable.Button>
                    <p role="status" className={styles.status}>
                        {outcome.model ? `Loaded ${outcome.loaded}.` : ""}
                    </p>
                </div>
                {outcome.issues.length > 0 ? (
                    <div role="alert" className={styles.issues}>
                        <p className={styles.issuesTitle}>Not loaded:</p>
                        <ul data-testid="issues" className={styles.list}>
                            {outcome.issues.map((issue) => (
                                <li key={`${issue.at}:${issue.message}`}>
                                    {issue.message}
                                    {typeof issue.at === "number" ? (
                                        <>
                                            , at character {issue.at + 1}:{" "}
                                            <code className={styles.excerpt}>
                                                {text.slice(
                                                    issue.at,
                                                    issue.at + 16,
                                                ) || "the end"}
                                            </code>
                                        </>
                                    ) : issue.at ? (
                                        `, at ${issue.at}`
                                    ) : null}
                                </li>
                            ))}
                        </ul>
                    </div>
                ) : null}
            </form>
            <GroupBlock />
        </QueryBuilder.Root>
    );
}

const OPTIONS = { fields: FIELDS };

const SAMPLE = "age > 30 AND (plan = 'pro' OR plan = 'team')";

/** What a load gives: the new model, or the issues that kept the old one. */
interface Outcome {
    readonly model?: QueryBuilderModel;
    /** what was loaded, in words */
    readonly loaded?: string;
    readonly issues: readonly {
        readonly message: string;
        /** an offset in the text, or a path in the document */
        readonly at?: number | string;
    }[];
}

/**
 * Parses a clause and loads it. The parser knows SQL, not the app's fields: a column the app has
 * no field for is the app's issue to report, and a document the model refuses
 * (`QueryBuilderValidationError`) is reported the same way.
 */
function loadSql(text: string): Outcome {
    const { query, issues } = parseSql(text);
    if (!query) return { issues };
    const unknown = [...new Set(fieldsOf(query.query))].filter(
        (name) => !FIELDS.some((field) => field.name === name),
    );
    if (unknown.length > 0) {
        return {
            issues: unknown.map((name) => ({
                message: `no field "${name}"`,
                at: text.indexOf(name),
            })),
        };
    }
    try {
        const rules = fieldsOf(query.query).length;
        return {
            model: createQueryBuilderModel(query, OPTIONS),
            loaded: `${rules} ${rules === 1 ? "rule" : "rules"}`,
            issues,
        };
    } catch (error) {
        if (!(error instanceof QueryBuilderValidationError)) throw error;
        return {
            issues: error.issues.map((issue) => ({
                message: issue.message,
                at: issue.path,
            })),
        };
    }
}

/** The fields a parsed node names: each rule's, and the other field of a field comparison. */
function fieldsOf(node: QueryNodeJson): string[] {
    if (node.type === "group") return node.rules.flatMap(fieldsOf);
    return node.valueSource === "field" && typeof node.value === "string"
        ? [node.field, node.value]
        : [node.field];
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

/** A group: its combinator and NOT, its buttons, its children. Without `nodeId`, the root. */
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
                    <Clickable.Button
                        variant="icon"
                        shape="square"
                        size="sm"
                        aria-label="Remove group"
                        onClick={() =>
                            model.run("node.remove", { nodeId: state.nodeId })
                        }
                    >
                        <X aria-hidden />
                    </Clickable.Button>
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
                aria-label="Remove rule"
                onClick={() => model.run("node.remove", { nodeId })}
            >
                <X aria-hidden />
            </Clickable.Button>
        </QueryBuilder.Rule>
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
