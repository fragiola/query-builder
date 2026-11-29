"use client";

import {
    createQueryBuilderModel,
    QueryBuilder,
    type QueryBuilderChild,
    type QueryDocumentJson,
    useGroup,
    useQueryBuilder,
} from "@fragiola/query-builder-react";
import { FolderPlus, Plus, Redo2, Undo2, X } from "lucide-react";
import {
    type KeyboardEvent,
    useLayoutEffect,
    useRef,
    useState,
    useSyncExternalStore,
} from "react";
import { Clickable } from "#/components/atoms/clickable";
import { COMBINATOR_LABELS, FIELDS } from "../_kit/fields";
import { focusAdded } from "../_kit/focus";
import { SIMPLE } from "../_kit/queries";
import { UndoHistory } from "../_kit/undo";
import { FieldSelect, OperatorSelect, ValueEditor } from "./controls";
import * as styles from "./styles";

// Undo and redo as app code over the command bus (`_kit/undo.ts`): every commit is a step, the
// keystrokes typed in one value one step. The model has no command that replaces its query, so an
// undo loads the kept document into a new model; the app renders the history's current model, and
// `Root` takes the new one (its nodes keep their ids, so the focus goes back to the same control).
export default function UndoRedo() {
    const [history] = useState(
        () => new UndoHistory(create(SIMPLE), (document) => create(document)),
    );
    // only the model: the buttons and the steps read the rest themselves, so typing renders them
    // and the edited control, not the whole query builder
    const model = useSyncExternalStore(
        history.subscribe,
        () => history.getSnapshot().model,
    );
    const root = useRef<HTMLDivElement>(null);
    const refocus = useRef<FocusTarget | null>(null);

    function step(direction: "undo" | "redo") {
        refocus.current = focusTarget(root.current);
        if (direction === "undo") history.undo();
        else history.redo();
    }

    // after an undo or a redo, back to the control that had the focus (else the example's root)
    // biome-ignore lint/correctness/useExhaustiveDependencies: runs for each new model
    useLayoutEffect(() => {
        const target = refocus.current;
        refocus.current = null;
        if (target) restoreFocus(root.current, target);
    }, [model]);

    function onKeyDown(event: KeyboardEvent) {
        if (event.nativeEvent.isComposing || event.altKey) return;
        if (!(event.ctrlKey || event.metaKey)) return;
        const key = event.key.toLowerCase();
        const redo = (key === "z" && event.shiftKey) || key === "y";
        if (key !== "z" && !redo) return;
        // the browser's own undo of an input would edit around the model: the history decides
        event.preventDefault();
        step(redo ? "redo" : "undo");
    }

    return (
        <QueryBuilder.Root
            model={model}
            ref={root}
            tabIndex={-1}
            onKeyDown={onKeyDown}
            className={styles.root}
        >
            <HistoryBar history={history} onStep={step} />
            <GroupBlock />
        </QueryBuilder.Root>
    );
}

const create = (document: QueryDocumentJson) =>
    createQueryBuilderModel(document, { fields: FIELDS });

/** What each command is called in the steps list: the names are the package's, the words the app's. */
const STEP_LABELS: Readonly<Record<string, string>> = {
    "rule.add": "Add a rule",
    "group.add": "Add a group",
    "node.remove": "Remove",
    "rule.set-field": "Change a field",
    "rule.set-operator": "Change an operator",
    "rule.set-value": "Edit a value",
    "group.set-combinator": "Switch AND / OR",
    "group.set-not": "Toggle NOT",
};

/** The Undo and Redo buttons and the steps undo goes back through, latest first. */
function HistoryBar({
    history,
    onStep,
}: {
    history: UndoHistory;
    onStep: (direction: "undo" | "redo") => void;
}) {
    const snapshot = useSyncExternalStore(
        history.subscribe,
        history.getSnapshot,
    );
    const steps = [...snapshot.undoSteps].reverse();
    return (
        <div className={styles.bar}>
            <div className={styles.buttons}>
                <Clickable.Button
                    variant="outline"
                    size="sm"
                    disabled={!snapshot.canUndo}
                    aria-keyshortcuts="Control+Z Meta+Z"
                    onClick={() => onStep("undo")}
                >
                    <Undo2 aria-hidden />
                    Undo
                </Clickable.Button>
                <Clickable.Button
                    variant="outline"
                    size="sm"
                    disabled={!snapshot.canRedo}
                    aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z Control+Y"
                    onClick={() => onStep("redo")}
                >
                    <Redo2 aria-hidden />
                    Redo
                </Clickable.Button>
            </div>
            <ol
                aria-label="Undo steps"
                data-testid="steps"
                className={styles.steps}
            >
                {steps.length === 0 ? (
                    <li className={styles.empty}>No changes yet</li>
                ) : (
                    steps.map((command, at) => (
                        // biome-ignore lint/suspicious/noArrayIndexKey: a step's place is its identity
                        <li key={at} className={styles.step}>
                            {STEP_LABELS[command] ?? command}
                        </li>
                    ))
                )}
            </ol>
        </div>
    );
}

/** A control by its node and its name: what survives a new model, whose nodes keep their ids. */
interface FocusTarget {
    readonly nodeId: string | null;
    readonly label: string | null;
}

function focusTarget(root: HTMLElement | null): FocusTarget | null {
    const active = document.activeElement;
    if (!root || !active || !root.contains(active)) return null;
    return {
        nodeId:
            active.closest("[data-node-id]")?.getAttribute("data-node-id") ??
            null,
        label: active.getAttribute("aria-label"),
    };
}

function restoreFocus(root: HTMLElement | null, target: FocusTarget) {
    if (!root) return;
    if (target.nodeId && target.label) {
        const node = root.querySelector(
            `[data-node-id="${CSS.escape(target.nodeId)}"]`,
        );
        const control = node?.querySelector<HTMLElement>(
            `[aria-label="${CSS.escape(target.label)}"]`,
        );
        if (control) {
            control.focus();
            return;
        }
    }
    // the control is gone (an undone rule), or a button just disabled: keep the keyboard here
    const active = document.activeElement;
    if (!active || active === document.body || active.matches(":disabled")) {
        root.focus();
    }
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
