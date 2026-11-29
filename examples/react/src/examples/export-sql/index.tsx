"use client";

import {
    createQueryBuilderModel,
    QueryBuilder,
    type QueryBuilderChild,
    useGroup,
    useQueryBuilder,
} from "@fragiola/query-builder-react";
import {
    formatSql,
    type SqlDialect,
} from "@fragiola/query-builder-react/format/sql";
import { FolderPlus, Plus, X } from "lucide-react";
import { useId, useMemo, useState, useSyncExternalStore } from "react";
import { Clickable } from "#/components/atoms/clickable";
import { Select } from "#/components/ui/select";
import { Switch } from "#/components/ui/switch";
import { COMBINATOR_LABELS, FIELDS } from "../_kit/fields";
import { focusAdded } from "../_kit/focus";
import { NESTED } from "../_kit/queries";
import { FieldSelect, OperatorSelect, ValueEditor } from "./controls";
import * as styles from "./styles";

// The query as a SQL WHERE clause, written again on every commit. `formatSql` is parameterized by
// default: each value is a placeholder in the dialect's style (`?`, `$1`, `@p1`) and its value is
// in `params`, to hand to the driver; only the configured `fields` are written, and what it cannot
// write is in `skipped`, never thrown. `inline: true` writes escaped literals instead: an explicit
// opt-in, for display or a tool that takes no parameters.
export default function ExportSql() {
    const [model] = useState(() =>
        createQueryBuilderModel(NESTED, { fields: FIELDS }),
    );
    return (
        <QueryBuilder.Root model={model} className={styles.root}>
            <GroupBlock />
            <SqlPanel />
        </QueryBuilder.Root>
    );
}

const DIALECTS: readonly { value: SqlDialect; label: string }[] = [
    { value: "ansi", label: "ANSI SQL" },
    { value: "postgres", label: "PostgreSQL" },
    { value: "mysql", label: "MySQL" },
    { value: "sqlite", label: "SQLite" },
    { value: "mssql", label: "SQL Server" },
];

/**
 * The SQL of the current query. It subscribes to the model itself: `get("query")` keeps its
 * identity until a commit changes the query, so this panel (and the edited control) is all that
 * renders again while typing.
 */
function SqlPanel() {
    const { model } = useQueryBuilder();
    const query = useSyncExternalStore(model.subscribe, () =>
        model.get("query"),
    );
    const [dialect, setDialect] = useState<SqlDialect>("postgres");
    const [inline, setInline] = useState(false);
    const { sql, params, skipped } = useMemo(
        () => formatSql(query, { fields: FIELDS, dialect, inline }),
        [query, dialect, inline],
    );
    const ids = { sql: useId(), params: useId(), inline: useId() };
    return (
        <div className={styles.panel}>
            <div className={styles.toolbar}>
                <Select.Root
                    items={DIALECTS}
                    value={dialect}
                    onValueChange={(value) => {
                        const picked = DIALECTS.find(
                            (each) => each.value === value,
                        );
                        if (picked) setDialect(picked.value);
                    }}
                >
                    <Select.Trigger
                        aria-label="Dialect"
                        className={styles.select}
                    >
                        <Select.Value />
                    </Select.Trigger>
                    <Select.Content>
                        {DIALECTS.map((each) => (
                            <Select.Item key={each.value} value={each.value}>
                                {each.label}
                            </Select.Item>
                        ))}
                    </Select.Content>
                </Select.Root>
                <span className={styles.choice}>
                    <Switch.Root
                        aria-labelledby={ids.inline}
                        checked={inline}
                        onCheckedChange={(checked) => setInline(checked)}
                    >
                        <Switch.Thumb />
                    </Switch.Root>
                    <span id={ids.inline}>Inline values</span>
                </span>
            </div>
            <section aria-labelledby={ids.sql} className={styles.output}>
                <span id={ids.sql} className={styles.caption}>
                    SQL
                </span>
                <pre
                    // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling block takes the keyboard
                    tabIndex={0}
                    data-testid="sql"
                    className={styles.code}
                >
                    {sql || "(no condition: every row)"}
                </pre>
            </section>
            <section aria-labelledby={ids.params} className={styles.output}>
                <span id={ids.params} className={styles.caption}>
                    Parameters
                </span>
                <pre
                    // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling block takes the keyboard
                    tabIndex={0}
                    data-testid="params"
                    className={styles.code}
                >
                    {JSON.stringify(params)}
                </pre>
            </section>
            {skipped.length > 0 ? (
                <p data-testid="skipped" className={styles.note}>
                    Left out: {skipped.map((each) => each.reason).join(", ")}
                </p>
            ) : null}
        </div>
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
