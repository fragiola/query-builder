"use client";

import {
    createQueryBuilderModel,
    QueryBuilder,
    type QueryBuilderChild,
    useGroup,
    useQueryBuilder,
} from "@fragiola/query-builder-react";
import { FolderPlus, Plus, X } from "lucide-react";
import { useId, useState } from "react";
import { Badge } from "#/components/atoms/badge";
import { Clickable } from "#/components/atoms/clickable";
import { COMBINATOR_LABELS, FIELDS } from "../_kit/fields";
import { focusAdded } from "../_kit/focus";
import { FieldSelect, OperatorSelect, ValueEditor } from "./controls";
import { DEEP } from "./query";
import * as styles from "./styles";

/** How deep groups may go: the root group is level 1. */
const MAX_LEVELS = 3;

// The model's `maxLevels` refuses any command that would put a group past the limit (`group.add`,
// `node.group`, a move). The app asks before it offers: `model.can` disables the button, and
// `model.check` gives the refusal, which the app words beside the button (`aria-describedby`).
export default function MaxLevels() {
    const [model] = useState(() =>
        createQueryBuilderModel(DEEP, {
            fields: FIELDS,
            maxLevels: MAX_LEVELS,
        }),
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

/** A group: its header, then its children. Without `nodeId`, the root group. */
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
                <QueryBuilder.Combinator
                    className={styles.combinator}
                    render={(props, combinator) => (
                        <button {...props}>
                            {COMBINATOR_LABELS[combinator.combinator]}
                        </button>
                    )}
                />
                <Badge variant="outline">
                    Level {state.level} of {MAX_LEVELS}
                </Badge>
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
                {/* the level is part of the group's state: a move re-renders it, and the check */}
                <AddGroup groupId={state.nodeId} level={state.level} />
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

/**
 * The group's "Group" button, offered only when the model would take it: `model.check` is a dry
 * run of `group.add`, with the refusal when it would not.
 */
function AddGroup({ groupId, level }: { groupId: string; level: number }) {
    const { model } = useQueryBuilder();
    const reasonId = useId();
    const check = model.check("group.add", { groupId });
    const reason = check.ok
        ? undefined
        : level >= MAX_LEVELS
          ? `Groups go at most ${MAX_LEVELS} levels deep.`
          : check.error.message;
    return (
        <>
            <Clickable.Button
                variant="ghost"
                size="sm"
                disabled={!check.ok}
                aria-describedby={reason ? reasonId : undefined}
                onClick={() => model.run("group.add", { groupId })}
            >
                <FolderPlus aria-hidden />
                Group
            </Clickable.Button>
            {reason ? (
                <span id={reasonId} className={styles.reason}>
                    {reason}
                </span>
            ) : null}
        </>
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
