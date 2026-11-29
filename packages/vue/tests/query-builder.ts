// The tests' query builder, as packages/react's: an app's assembly of the primitives and the
// composables, every component named so a render count tells them apart, written as templates
// (compiled at runtime, as an app's single-file components are: their slots stable).
import {
    type AnyFeature,
    createQueryBuilderModel,
    type FieldConfig,
    type QueryBuilderModel,
    type QueryDocumentJson,
} from "@fragiola/query-builder";
import { mount } from "@vue/test-utils";
import { type Component, type ComponentOptions, defineComponent } from "vue";
import { DropIndicator } from "../src/drag-and-drop";
import {
    QueryBuilder,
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

/** The primitives as a template names them (`<QueryBuilder.Rule>`), and the drop indicator. */
export const PRIMITIVES: Record<string, Component> = {
    ...Object.fromEntries(
        Object.entries(QueryBuilder).map(([name, part]) => [
            `QueryBuilder.${name}`,
            part as Component,
        ]),
    ),
    DropIndicator: DropIndicator as Component,
};

/** A component of a template, the primitives and `components` registered in it. */
export function view(
    name: string,
    template: string,
    options: {
        props?: string[];
        components?: Record<string, Component>;
        setup?: ComponentOptions["setup"];
    } = {},
): Component {
    return defineComponent({
        name,
        props: options.props ?? [],
        components: { ...PRIMITIVES, ...options.components },
        setup: options.setup,
        template,
    });
}

export const FieldSelect = view(
    "FieldSelect",
    `<select aria-label="Field" v-bind="props" :value="state.field" @change="set($event.target.value)">
        <option v-for="field in state.fields" :key="field" :value="field">{{ field }}</option>
    </select>`,
    { setup: () => useRuleField() },
);

export const OperatorSelect = view(
    "OperatorSelect",
    `<select aria-label="Operator" v-bind="props" :value="state.operator" @change="set($event.target.value)">
        <option v-for="operator in state.operators" :key="operator" :value="operator">{{ operator }}</option>
    </select>`,
    { setup: () => useRuleOperator() },
);

export const ValueInput = view(
    "ValueInput",
    `<input v-if="state.editor !== 'none'" aria-label="Value" v-bind="props"
        :value="String(state.value ?? '')" @input="set($event.target.value)" />`,
    { setup: () => useRuleValue() },
);

export const AppRule = view(
    "AppRule",
    `<QueryBuilder.Rule :node-id="nodeId">
        <QueryBuilder.Handle aria-label="Rule" />
        <FieldSelect />
        <OperatorSelect />
        <ValueInput />
        <DropIndicator />
    </QueryBuilder.Rule>`,
    {
        props: ["nodeId"],
        components: { FieldSelect, OperatorSelect, ValueInput },
    },
);

/** The app's empty state: a message and an action (inside `QueryBuilder.Empty`). */
export const AppEmpty = view(
    "AppEmpty",
    `<p>No rules. <button type="button" @click="add">Add rule</button></p>`,
    {
        setup() {
            const { model } = useQueryBuilder();
            const { state } = useGroup();
            return {
                add: () =>
                    model.run("rule.add", {
                        groupId: state.value.nodeId,
                    }),
            };
        },
    },
);

// a component's template names itself by its `name` (the recursion)
export const AppGroup = view(
    "AppGroup",
    `<QueryBuilder.Group :node-id="nodeId" aria-label="Group">
        <QueryBuilder.Handle aria-label="Group" />
        <QueryBuilder.Combinator>Combinator</QueryBuilder.Combinator>
        <QueryBuilder.Not>Not</QueryBuilder.Not>
        <QueryBuilder.Rules v-slot="{ child }">
            <AppGroup v-if="child.type === 'group'" :node-id="child.id" />
            <AppRule v-else :node-id="child.id" />
        </QueryBuilder.Rules>
        <QueryBuilder.Empty><AppEmpty /></QueryBuilder.Empty>
        <DropIndicator />
    </QueryBuilder.Group>`,
    { props: ["nodeId"], components: { AppRule, AppEmpty } },
);

export const App = view(
    "App",
    `<QueryBuilder.Root :model="model" :features="features">
        <AppGroup />
    </QueryBuilder.Root>`,
    { props: ["model", "features"], components: { AppGroup } },
);

/** Mounts the app (or `component`) in the document, with `props`. */
export function mountApp(
    props: { model: QueryBuilderModel; features?: readonly AnyFeature[] },
    options: { component?: Component; mixins?: ComponentOptions[] } = {},
) {
    return mount(options.component ?? App, {
        props,
        attachTo: document.body,
        global: { mixins: options.mixins ?? [] },
    });
}

/** A part's element of a node. */
export function part(name: string, nodeId?: string): HTMLElement {
    const selector = `[data-query-builder-part="${name}"]${nodeId === undefined ? "" : `[data-node-id="${nodeId}"]`}`;
    const element = document.querySelector<HTMLElement>(selector);
    if (!element) throw new Error(`no ${selector}`);
    return element;
}
