"use client";

import {
    type Announcement,
    createQueryBuilderModel,
    QueryBuilder,
    type QueryBuilderChild,
    useGroup,
    useQueryBuilder,
    useRuleField,
} from "@fragiola/query-builder-react";
import { Brackets, CircleDot, FolderPlus, Plus, X } from "lucide-react";
import { useState } from "react";
import { Clickable } from "#/components/atoms/clickable";
import { announcementText } from "../_kit/announce";
import { COMBINATOR_LABELS, FIELDS, fieldLabel } from "../_kit/fields";
import { focusAdded } from "../_kit/focus";
import { NESTED } from "../_kit/queries";
import { FieldSelect, OperatorSelect, ValueEditor } from "./controls";
import * as styles from "./styles";

// The structure is one tab stop: every rule and group has a `QueryBuilder.Handle`, and the engine
// keeps a roving focus over them (one handle is `tabindex="0"`, the others `-1`). The arrows,
// Home and End move it; after an add the new node's handle has the focus, after a removal the
// next sibling's. The engine says what happened as data (`onAnnounce`); the words are the app's
// (`_kit/announce.ts`), in a live region of its own.
export default function Keyboard() {
    const [model] = useState(() =>
        createQueryBuilderModel(NESTED, { fields: FIELDS }),
    );
    const [message, setMessage] = useState("");
    const announce = (announcement: Announcement) => {
        const text = announcementText(model, announcement);
        if (text) setMessage(text);
    };
    return (
        <QueryBuilder.Root
            model={model}
            onAnnounce={announce}
            className={styles.root}
        >
            <GroupBlock />
            <div className={styles.footer}>
                <p id={HELP_ID} className={styles.help}>
                    Tab to the query's handles, then: <kbd>↑</kbd> <kbd>↓</kbd>{" "}
                    previous and next, <kbd>Home</kbd> <kbd>End</kbd> first and
                    last, <kbd>←</kbd> the parent group, <kbd>→</kbd> into a
                    group. Tab again goes on to the controls.
                </p>
                <p
                    role="status"
                    data-testid="announcer"
                    className={styles.announcer}
                >
                    {message}
                </p>
            </div>
        </QueryBuilder.Root>
    );
}

/** The keyboard help, which every handle names as its description. */
const HELP_ID = "query-keyboard-help";

// Stable children function and item props: an edit calls no child again.
function renderChild(child: QueryBuilderChild) {
    return child.type === "group" ? (
        <GroupBlock nodeId={child.id} />
    ) : (
        <RuleRow nodeId={child.id} />
    );
}

const ITEM = { className: styles.item };

/** A group: its handle and header, then its children. Without `nodeId`, the root group. */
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
                <QueryBuilder.Handle
                    aria-label={root ? "Query" : "Group"}
                    aria-describedby={HELP_ID}
                    className={styles.handle}
                >
                    <Brackets aria-hidden />
                </QueryBuilder.Handle>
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
            <RuleHandle />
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

/** A rule's handle, named after its field: "Rule: Age". */
function RuleHandle() {
    const { state } = useRuleField();
    return (
        <QueryBuilder.Handle
            aria-label={`Rule: ${fieldLabel(FIELDS, state.field)}`}
            aria-describedby={HELP_ID}
            className={styles.handle}
        >
            <CircleDot aria-hidden />
        </QueryBuilder.Handle>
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
