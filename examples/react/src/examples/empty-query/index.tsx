"use client";

import {
    createQueryBuilderModel,
    QueryBuilder,
    type QueryBuilderChild,
    useGroup,
    useQueryBuilder,
} from "@fragiola/query-builder-react";
import { formatCel } from "@fragiola/query-builder-react/format/cel";
import { formatJsonLogic } from "@fragiola/query-builder-react/format/jsonlogic";
import { formatMongoDb } from "@fragiola/query-builder-react/format/mongodb";
import { formatSql } from "@fragiola/query-builder-react/format/sql";
import { FolderPlus, Plus, X } from "lucide-react";
import { useId, useMemo, useState, useSyncExternalStore } from "react";
import { Clickable } from "#/components/atoms/clickable";
import { COMBINATOR_LABELS, FIELDS } from "../_kit/fields";
import { focusAdded } from "../_kit/focus";
import { FieldSelect, OperatorSelect, ValueEditor } from "./controls";
import * as styles from "./styles";

// A query that starts with no rules. `QueryBuilder.Empty` renders the app's empty state (a message
// and the add actions) only while a group has no children: at the root here, and in a new group.
// An empty group is no condition, so every format writes its match-all for an empty query (SQL
// `1 = 1`, MongoDB `{}`, JsonLogic and CEL `true`), and an unfinished group never empties the
// result: an empty `or` inside an `and` is left out.
export default function EmptyQuery() {
    const [model] = useState(() =>
        createQueryBuilderModel(EMPTY, { fields: FIELDS }),
    );
    return (
        <QueryBuilder.Root model={model} className={styles.root}>
            <GroupBlock />
            <FormatsPanel />
        </QueryBuilder.Root>
    );
}

/** A document with no rules yet: the builder shows its empty state. */
const EMPTY = {
    version: 1,
    query: { type: "group", combinator: "and", rules: [] },
} as const;

/**
 * The four outputs of the current query, side by side. It subscribes to the model itself:
 * `get("query")` keeps its identity until a commit changes the query, so only this panel (and
 * the edited control) renders again while typing.
 */
function FormatsPanel() {
    const { model } = useQueryBuilder();
    const query = useSyncExternalStore(model.subscribe, () =>
        model.get("query"),
    );
    const outputs = useMemo(() => {
        const options = { fields: FIELDS };
        const sql = formatSql(query, options);
        const mongo = formatMongoDb(query, options);
        const logic = formatJsonLogic(query, options);
        const cel = formatCel(query, options);
        return [
            {
                id: "sql",
                label: "SQL",
                text: sql.sql,
                skipped: sql.skipped.length,
            },
            {
                id: "mongodb",
                label: "MongoDB",
                text: JSON.stringify(mongo.query, null, 2),
                skipped: mongo.skipped.length,
            },
            {
                id: "jsonlogic",
                label: "JsonLogic",
                text: JSON.stringify(logic.logic, null, 2),
                skipped: logic.skipped.length,
            },
            {
                id: "cel",
                label: "CEL",
                text: cel.cel,
                skipped: cel.skipped.length,
            },
        ];
    }, [query]);
    return (
        <div className={styles.panel}>
            {outputs.map((output) => (
                <Output key={output.id} {...output} />
            ))}
        </div>
    );
}

function Output(props: {
    id: string;
    label: string;
    text: string;
    skipped: number;
}) {
    const caption = useId();
    return (
        <section aria-labelledby={caption} className={styles.output}>
            <span id={caption} className={styles.caption}>
                {props.label}
                {props.skipped > 0 ? ` (${props.skipped} left out)` : null}
            </span>
            <pre
                // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling block takes the keyboard
                tabIndex={0}
                data-testid={props.id}
                className={styles.code}
            >
                {props.text}
            </pre>
        </section>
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
