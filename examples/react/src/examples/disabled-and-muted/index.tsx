"use client";

import {
    createQueryBuilderModel,
    QueryBuilder,
    type QueryBuilderChild,
    type QueryBuilderModel,
    useGroup,
    useQueryBuilder,
    useRule,
} from "@fragiola/query-builder-react";
import { formatSql } from "@fragiola/query-builder-react/format/sql";
import {
    FolderPlus,
    Lock,
    LockOpen,
    Plus,
    Volume2,
    VolumeX,
    X,
} from "lucide-react";
import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import { Badge } from "#/components/atoms/badge";
import { Clickable } from "#/components/atoms/clickable";
import { COMBINATOR_LABELS, FIELDS } from "../_kit/fields";
import { focusAdded } from "../_kit/focus";
import { NESTED } from "../_kit/queries";
import { FieldSelect, OperatorSelect, ValueEditor } from "./controls";
import * as styles from "./styles";

// Two flags on any node, each a command: `node.set-disabled` locks a rule or a group (the model
// refuses every edit under a locked node, and its controls get `state.disabled`), `node.set-muted`
// mutes it (it stays in the query, the formatters leave it out). The parts mark both
// (`data-disabled`, `data-muted`), for the styles; the SQL beside the query is `formatSql` of the
// document, again after every commit.
export default function DisabledAndMuted() {
    const [model] = useState(() =>
        createQueryBuilderModel(NESTED, { fields: FIELDS }),
    );
    return (
        <QueryBuilder.Root model={model} className={styles.root}>
            <GroupBlock />
            <SqlPreview model={model} />
        </QueryBuilder.Root>
    );
}

/** The query as SQL: the model's document after each commit, muted nodes left out. */
function SqlPreview({ model }: { model: QueryBuilderModel }) {
    // the root group keeps its identity until a commit changes the query
    const query = useSyncExternalStore(
        model.subscribe,
        () => model.get("query"),
        () => model.get("query"),
    );
    // biome-ignore lint/correctness/useExhaustiveDependencies: a new root is a new document
    const { sql, params } = useMemo(
        () => formatSql(model.get("query-json"), { fields: FIELDS }),
        [model, query],
    );
    return (
        <section aria-label="SQL" className={styles.preview}>
            <h2 className={styles.previewTitle}>WHERE</h2>
            <pre data-testid="sql" className={styles.sql}>
                {sql}
            </pre>
            <p className={styles.params}>
                Parameters:{" "}
                {params.map((param) => JSON.stringify(param)).join(", ")}
            </p>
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

/** A group: its header with its lock and mute, then its children. Without `nodeId`, the root. */
function GroupBlock({ nodeId }: { nodeId?: string }) {
    const { model } = useQueryBuilder();
    const { state } = useGroup(nodeId);
    const root = state.level === 1;
    const name = root ? "Query" : `Group at level ${state.level}`;
    return (
        <QueryBuilder.Group
            nodeId={nodeId}
            aria-label={name}
            className={styles.group}
        >
            <div className={styles.header}>
                <QueryBuilder.Combinator
                    className={styles.combinator}
                    render={(props, combinator) => (
                        <button {...props}>
                            {COMBINATOR_LABELS[combinator.combinator]}
                        </button>
                    )}
                />
                <Flags muted={state.muted} disabled={state.disabled} />
                <span className={styles.spacer} />
                <Clickable.Button
                    variant="ghost"
                    size="sm"
                    disabled={state.disabled}
                    onClick={() =>
                        model.run("rule.add", { groupId: state.nodeId })
                    }
                >
                    <Plus aria-hidden />
                    Rule
                </Clickable.Button>
                <LockToggle
                    nodeId={state.nodeId}
                    label={root ? "Lock query" : "Lock group"}
                />
                {root ? null : (
                    <>
                        <MuteToggle nodeId={state.nodeId} label="Mute group" />
                        <Clickable.Button
                            variant="icon"
                            shape="square"
                            size="sm"
                            aria-label="Remove group"
                            disabled={state.disabled}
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
    const { state } = useRule(nodeId);
    return (
        <QueryBuilder.Rule nodeId={nodeId} className={styles.rule}>
            <FieldSelect />
            <OperatorSelect />
            <ValueEditor />
            <Flags muted={state.muted} disabled={state.disabled} />
            <span className={styles.spacer} />
            <LockToggle nodeId={nodeId} label="Lock rule" />
            <MuteToggle nodeId={nodeId} label="Mute rule" />
            <Clickable.Button
                variant="icon"
                shape="square"
                size="sm"
                aria-label="Remove rule"
                disabled={state.disabled}
                onClick={() => model.run("node.remove", { nodeId })}
            >
                <X aria-hidden />
            </Clickable.Button>
        </QueryBuilder.Rule>
    );
}

/** What a node is, in words: locked (itself or by a group above it), muted. */
function Flags({ muted, disabled }: { muted: boolean; disabled: boolean }) {
    return (
        <>
            {disabled ? <Badge variant="outline">Locked</Badge> : null}
            {muted ? <Badge variant="outline">Muted</Badge> : null}
        </>
    );
}

/**
 * A node's own flag, and whether flipping it is allowed (`model.can`): a node under a locked group
 * can be neither unlocked nor muted. Read again after every commit, as a primitive string.
 */
function useFlag(nodeId: string, flag: "disabled" | "muted") {
    const { model } = useQueryBuilder();
    const read = useCallback(() => {
        const on = !!model.get("node-by", { id: nodeId })?.[flag];
        const allowed =
            flag === "disabled"
                ? model.can("node.set-disabled", { nodeId, disabled: !on })
                : model.can("node.set-muted", { nodeId, muted: !on });
        // a string: the same snapshot until one of the two changes
        return `${on}:${allowed}`;
    }, [model, nodeId, flag]);
    const [on, allowed] = useSyncExternalStore(model.subscribe, read, read)
        .split(":")
        .map((part) => part === "true");
    return { on: !!on, allowed: !!allowed, model };
}

function LockToggle({ nodeId, label }: { nodeId: string; label: string }) {
    const { on, allowed, model } = useFlag(nodeId, "disabled");
    return (
        <Clickable.Button
            variant="icon"
            shape="square"
            size="sm"
            aria-label={label}
            aria-pressed={on}
            disabled={!allowed}
            className={styles.toggle}
            onClick={() =>
                model.run("node.set-disabled", { nodeId, disabled: !on })
            }
        >
            {on ? <Lock aria-hidden /> : <LockOpen aria-hidden />}
        </Clickable.Button>
    );
}

function MuteToggle({ nodeId, label }: { nodeId: string; label: string }) {
    const { on, allowed, model } = useFlag(nodeId, "muted");
    return (
        <Clickable.Button
            variant="icon"
            shape="square"
            size="sm"
            aria-label={label}
            aria-pressed={on}
            disabled={!allowed}
            className={styles.toggle}
            onClick={() => model.run("node.set-muted", { nodeId, muted: !on })}
        >
            {on ? <VolumeX aria-hidden /> : <Volume2 aria-hidden />}
        </Clickable.Button>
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
