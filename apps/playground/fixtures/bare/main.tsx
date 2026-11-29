// The unstyled fixture Playwright drives (e2e/fixture.spec.ts): every primitive with native
// controls, drag and drop on, a live region. No Fragiola UI and no theme: it checks the library's
// own behaviour and accessibility in a real browser.
import {
    type Announcement,
    createQueryBuilderModel,
    QueryBuilder,
    type QueryBuilderChild,
    useQueryBuilder,
    useRuleField,
    useRuleOperator,
    useRuleValue,
} from "@fragiola/query-builder-react";
import {
    DropIndicator,
    dragAndDrop,
} from "@fragiola/query-builder-react/drag-and-drop";
import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";

const FEATURES = [dragAndDrop()];
const FIELDS = [
    { name: "name", datatype: "text" as const },
    { name: "age", datatype: "number" as const },
];

const QUERY = {
    version: 1 as const,
    query: {
        type: "group" as const,
        id: "root",
        combinator: "and",
        rules: [
            {
                type: "rule" as const,
                id: "r1",
                field: "name",
                operator: "=",
                value: "Ada",
            },
            {
                type: "rule" as const,
                id: "r2",
                field: "age",
                operator: ">",
                value: 30,
            },
            {
                type: "group" as const,
                id: "g1",
                combinator: "or",
                rules: [
                    {
                        type: "rule" as const,
                        id: "r3",
                        field: "name",
                        operator: "=",
                        value: "Grace",
                    },
                ],
            },
        ],
    },
};

function Field() {
    const { state, props, set } = useRuleField();
    return (
        <select
            {...props}
            aria-label="Field"
            value={state.field}
            onChange={(event) => set(event.target.value)}
        >
            {state.fields.map((name) => (
                <option key={name}>{name}</option>
            ))}
        </select>
    );
}

function Operator() {
    const { state, props, set } = useRuleOperator();
    return (
        <select
            {...props}
            aria-label="Operator"
            value={state.operator}
            onChange={(event) => set(event.target.value)}
        >
            {state.operators.map((name) => (
                <option key={name}>{name}</option>
            ))}
        </select>
    );
}

function Value() {
    const { state, props, set } = useRuleValue();
    return state.editor === "none" ? null : (
        <input
            {...props}
            aria-label="Value"
            value={String(state.value ?? "")}
            onChange={(event) => set(event.target.value)}
        />
    );
}

function Remove({ nodeId }: { nodeId: string }) {
    const { model } = useQueryBuilder();
    return (
        <button
            type="button"
            aria-label={`Remove ${nodeId}`}
            onClick={() => model.run("node.remove", { nodeId })}
        >
            ×
        </button>
    );
}

function Add({ groupId }: { groupId: string }) {
    const { model } = useQueryBuilder();
    return (
        <button
            type="button"
            onClick={() => model.run("rule.add", { groupId })}
        >
            Add rule to {groupId}
        </button>
    );
}

const ROW = {
    display: "flex",
    gap: 8,
    alignItems: "center",
    padding: "4px 0",
    position: "relative",
} as const;
const INDICATOR = {
    position: "absolute",
    insetInline: 0,
    height: 2,
    background: "currentColor",
} as const;

function renderChild(child: QueryBuilderChild) {
    return child.type === "group" ? (
        <Group nodeId={child.id} />
    ) : (
        <QueryBuilder.Rule nodeId={child.id} style={ROW}>
            <QueryBuilder.Handle aria-label={`Rule ${child.id}`}>
                ⋮
            </QueryBuilder.Handle>
            <Field />
            <Operator />
            <Value />
            <Remove nodeId={child.id} />
            <DropIndicator
                style={(state) => ({
                    ...INDICATOR,
                    [state.position === "before" ? "top" : "bottom"]: 0,
                })}
            />
        </QueryBuilder.Rule>
    );
}

function Group({ nodeId }: { nodeId?: string }) {
    const { model } = useQueryBuilder();
    const id = nodeId ?? model.get("query").id;
    return (
        <QueryBuilder.Group
            nodeId={nodeId}
            aria-label={`Group ${id}`}
            style={{ border: "1px solid", padding: 8, position: "relative" }}
        >
            <div style={ROW}>
                <QueryBuilder.Handle aria-label={`Group ${id}`}>
                    ⋮
                </QueryBuilder.Handle>
                <QueryBuilder.Combinator
                    render={(props, state) => (
                        <button {...props}>{state.combinator}</button>
                    )}
                />
                <QueryBuilder.Not>not</QueryBuilder.Not>
                <Add groupId={id} />
            </div>
            <QueryBuilder.Rules style={{ paddingInlineStart: 24 }}>
                {renderChild}
            </QueryBuilder.Rules>
            <DropIndicator style={{ ...INDICATOR, bottom: 0 }} />
        </QueryBuilder.Group>
    );
}

function Fixture() {
    const [model] = useState(() =>
        createQueryBuilderModel(QUERY, { fields: FIELDS }),
    );
    const [said, setSaid] = useState("");
    return (
        <main style={{ padding: 16, fontFamily: "system-ui" }}>
            <h1>Bare query builder</h1>
            <QueryBuilder.Root
                model={model}
                features={FEATURES}
                onAnnounce={(announcement: Announcement) =>
                    setSaid(`${announcement.kind} ${announcement.nodeId}`)
                }
            >
                <Group />
            </QueryBuilder.Root>
            <div role="status" data-testid="announcer">
                {said}
            </div>
            <pre data-testid="query">
                {JSON.stringify(model.get("query-json"))}
            </pre>
        </main>
    );
}

const root = document.getElementById("root");
if (root) {
    createRoot(root).render(
        <StrictMode>
            <Fixture />
        </StrictMode>,
    );
}
