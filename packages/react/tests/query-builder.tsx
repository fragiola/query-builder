// The tests' query builder: an app's assembly of the primitives and the part hooks, every component
// named so a render count tells them apart, the children function stable (a module function).
import {
    type AnyFeature,
    createQueryBuilderModel,
    type FieldConfig,
    type QueryBuilderModel,
    type QueryDocumentJson,
} from "@fragiola/query-builder";
import { DropIndicator } from "../src/drag-and-drop";
import {
    QueryBuilder,
    type QueryBuilderChild,
    useGroup,
    useQueryBuilder,
    useRuleField,
    useRuleOperator,
    useRuleValue,
} from "../src/index";

export const FIELDS: readonly FieldConfig[] = [
    // an empty name is invalid (D4: validation is data, never a block)
    { name: "name", datatype: "text", validator: (rule) => rule.value !== "" },
    { name: "age", datatype: "number", valueSources: ["value", "field"] },
    { name: "member", datatype: "boolean" },
    {
        name: "country",
        datatype: "select",
        values: [{ value: "pt" }, { value: "br" }],
    },
];

/** A root with two rules and a group of one: r1, r2, g1 (r3). */
export const SMALL: QueryDocumentJson = {
    version: 1,
    query: {
        type: "group",
        id: "root",
        combinator: "and",
        rules: [
            {
                type: "rule",
                id: "r1",
                field: "name",
                operator: "=",
                value: "Ada",
            },
            { type: "rule", id: "r2", field: "age", operator: ">", value: 30 },
            {
                type: "group",
                id: "g1",
                combinator: "or",
                rules: [
                    {
                        type: "rule",
                        id: "r3",
                        field: "member",
                        operator: "=",
                        value: true,
                    },
                ],
            },
        ],
    },
};

/** A model of `json` (default: the small query), its new ids from a counter. */
export function modelOf(json: QueryDocumentJson = SMALL): QueryBuilderModel {
    let next = 0;
    return createQueryBuilderModel(json, {
        fields: FIELDS,
        createId: () => `new${++next}`,
    });
}

/** A flat query of `count` rules (`r0`, `r1`, …). */
export function flat(count: number): QueryDocumentJson {
    return {
        version: 1,
        query: {
            type: "group",
            id: "root",
            combinator: "and",
            rules: Array.from({ length: count }, (_, index) => ({
                type: "rule" as const,
                id: `r${index}`,
                field: "name",
                operator: "=",
                value: `v${index}`,
            })),
        },
    };
}

export function FieldSelect() {
    const { state, props, set } = useRuleField();
    return (
        <select
            aria-label="Field"
            {...props}
            value={state.field}
            onChange={(event) => set(event.target.value)}
        >
            {state.fields.map((field) => (
                <option key={field} value={field}>
                    {field}
                </option>
            ))}
        </select>
    );
}

export function OperatorSelect() {
    const { state, props, set } = useRuleOperator();
    return (
        <select
            aria-label="Operator"
            {...props}
            value={state.operator}
            onChange={(event) => set(event.target.value)}
        >
            {state.operators.map((operator) => (
                <option key={operator} value={operator}>
                    {operator}
                </option>
            ))}
        </select>
    );
}

export function ValueInput() {
    const { state, props, set } = useRuleValue();
    if (state.editor === "none") return null;
    return (
        <input
            aria-label="Value"
            {...props}
            value={String(state.value ?? "")}
            onChange={(event) => set(event.target.value)}
        />
    );
}

export function AppRule(props: { nodeId: string }) {
    return (
        <QueryBuilder.Rule nodeId={props.nodeId}>
            <QueryBuilder.Handle aria-label="Rule" />
            <FieldSelect />
            <OperatorSelect />
            <ValueInput />
            <DropIndicator />
        </QueryBuilder.Rule>
    );
}

export function AppGroup(props: { nodeId?: string }) {
    return (
        <QueryBuilder.Group nodeId={props.nodeId} aria-label="Group">
            <QueryBuilder.Handle aria-label="Group" />
            <QueryBuilder.Combinator>Combinator</QueryBuilder.Combinator>
            <QueryBuilder.Not>Not</QueryBuilder.Not>
            <QueryBuilder.Rules>{renderChild}</QueryBuilder.Rules>
            <QueryBuilder.Empty>
                <AppEmpty />
            </QueryBuilder.Empty>
            <DropIndicator />
        </QueryBuilder.Group>
    );
}

/** The app's empty state: a message and an action (inside `QueryBuilder.Empty`). */
export function AppEmpty() {
    const { model } = useQueryBuilder();
    const { state } = useGroup();
    return (
        <p>
            No rules.{" "}
            <button
                type="button"
                onClick={() => model.run("rule.add", { groupId: state.nodeId })}
            >
                Add rule
            </button>
        </p>
    );
}

export function renderChild(child: QueryBuilderChild) {
    return child.type === "group" ? (
        <AppGroup nodeId={child.id} />
    ) : (
        <AppRule nodeId={child.id} />
    );
}

export function App(props: {
    model: QueryBuilderModel;
    features?: readonly AnyFeature[];
}) {
    return (
        <QueryBuilder.Root model={props.model} features={props.features}>
            <AppGroup />
        </QueryBuilder.Root>
    );
}

/** A part's element of a node. */
export function part(name: string, nodeId?: string): HTMLElement {
    const selector = `[data-query-builder-part="${name}"]${nodeId === undefined ? "" : `[data-node-id="${nodeId}"]`}`;
    const element = document.querySelector<HTMLElement>(selector);
    if (!element) throw new Error(`no ${selector}`);
    return element;
}
