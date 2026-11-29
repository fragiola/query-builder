"use client";

import {
    createQueryBuilderModel,
    QueryBuilder,
    type QueryBuilderChild,
    type QueryDocumentJson,
    useGroup,
    useQueryBuilder,
} from "@fragiola/query-builder-react";
import { FolderPlus, Plus, RotateCcw, X } from "lucide-react";
import {
    useEffect,
    useId,
    useMemo,
    useState,
    useSyncExternalStore,
} from "react";
import { Clickable } from "#/components/atoms/clickable";
import { COMBINATOR_LABELS, FIELDS } from "../_kit/fields";
import { forgetQuery, persistQuery, restoreQuery } from "../_kit/persist";
import { SIMPLE } from "../_kit/queries";
import { FieldSelect, OperatorSelect, ValueEditor } from "./controls";
import * as styles from "./styles";

// The model is the app's: there is no `query` prop to control. The app creates the model from the
// saved document (or its default), saves the document after every commit (`model.subscribe`, in
// `persistQuery`), and shows it as JSON. A reset forgets the saved document and creates a new model
// from the default: `Root` receives it, and the query builder starts again.
export default function ControlledAndPersistence() {
    const [model, setModel] = useState(() =>
        create(restoreQuery(STORAGE_KEY) ?? SIMPLE),
    );
    // every commit of this model is saved; a new model (the reset) is saved from then on
    useEffect(() => persistQuery(STORAGE_KEY, model), [model]);
    return (
        <QueryBuilder.Root model={model} className={styles.root}>
            <div className={styles.toolbar}>
                <span className={styles.hint}>
                    Saved in this browser on every change: reload the page to
                    get it back.
                </span>
                <Clickable.Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                        forgetQuery(STORAGE_KEY);
                        setModel(create(SIMPLE));
                    }}
                >
                    <RotateCcw aria-hidden />
                    Reset
                </Clickable.Button>
            </div>
            <GroupBlock />
            <JsonView />
        </QueryBuilder.Root>
    );
}

const STORAGE_KEY = "fragiola-query-builder:controlled-and-persistence";

const create = (json: QueryDocumentJson) =>
    createQueryBuilderModel(json, { fields: FIELDS });

/**
 * The document as JSON, written again on every commit. `get("query")` keeps its identity until a
 * commit changes the query, so this view (and the edited control) is all that renders again while
 * typing; the document around it is `{ version: 1, query }`, what `get("query-json")` gives.
 */
function JsonView() {
    const { model } = useQueryBuilder();
    const query = useSyncExternalStore(model.subscribe, () =>
        model.get("query"),
    );
    const json = useMemo(
        () => JSON.stringify({ version: 1, query }, null, 2),
        [query],
    );
    const caption = useId();
    return (
        <section aria-labelledby={caption} className={styles.panel}>
            <span id={caption} className={styles.caption}>
                Document
            </span>
            <pre
                // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling block takes the keyboard
                tabIndex={0}
                data-testid="json"
                className={styles.code}
            >
                {json}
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
