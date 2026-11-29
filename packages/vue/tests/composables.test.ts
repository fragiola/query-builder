// The part composables (D10): each control's state and its command, on the app's own elements.
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { defineComponent, h, ref } from "vue";
import {
    QueryBuilder,
    useGroup,
    useGroupCombinator,
    useQueryBuilder,
    useRule,
    useRuleField,
    useRuleOperator,
    useRuleValue,
    useRuleValueSource,
} from "../src/index";
import { modelOf } from "./query-builder";
import { flush } from "./render-counter";

/** A component that calls `composable` in its setup and keeps what it gave in `seen.current`. */
function spy<R>(composable: () => R) {
    const seen: { current: R | undefined } = { current: undefined };
    const Probe = defineComponent({
        name: "ComposableProbe",
        setup() {
            seen.current = composable();
            return () => null;
        },
    });
    return { seen, probe: () => h(Probe) };
}

const inRoot = (model: ReturnType<typeof modelOf>, children: () => unknown) =>
    mount(() => h(QueryBuilder.Root, { model }, { default: children }), {
        attachTo: document.body,
    });

describe("the part composables", () => {
    it("give each control's state and run its command", async () => {
        const model = modelOf();
        const field = spy(() => useRuleField("r2"));
        const operator = spy(() => useRuleOperator("r2"));
        const value = spy(() => useRuleValue("r2"));
        const source = spy(() => useRuleValueSource("r2"));
        const combinator = spy(() => useGroupCombinator("g1"));
        inRoot(model, () => [
            field.probe(),
            operator.probe(),
            value.probe(),
            source.probe(),
            combinator.probe(),
        ]);
        await flush();
        expect(field.seen.current?.state.value).toMatchObject({
            field: "age",
            fields: ["name", "age", "member", "country"],
            disabled: false,
        });
        expect(operator.seen.current?.state.value.operators).toContain(
            "between",
        );
        expect(value.seen.current?.state.value).toMatchObject({
            value: 30,
            editor: "number",
            arity: 1,
            valueSource: "value",
        });
        expect(value.seen.current?.props.value).toMatchObject({
            "data-query-builder-part": "value",
            "data-node-id": "r2",
            disabled: false,
            "aria-invalid": false,
        });
        expect(source.seen.current?.state.value.valueSources).toEqual([
            "value",
            "field",
        ]);
        operator.seen.current?.set("between");
        await flush();
        expect(value.seen.current?.state.value).toMatchObject({
            arity: 2,
            value: [0, 0],
        });
        value.seen.current?.set([18, 65]);
        expect(model.get("node-by", { id: "r2" })).toMatchObject({
            value: [18, 65],
        });
        source.seen.current?.set("field");
        await flush();
        expect(value.seen.current?.state.value).toMatchObject({
            valueSource: "field",
            editor: "select",
        });
        field.seen.current?.set("name");
        await flush();
        expect(operator.seen.current?.state.value.operator).toBe("=");
        combinator.seen.current?.set("and");
        await flush();
        expect(combinator.seen.current?.state.value.combinator).toBe("and");
    });

    it("read the enclosing node, else the root group", async () => {
        const model = modelOf();
        const group = spy(() => useGroup());
        const inner = spy(() => useGroup());
        const rule = spy(() => useRule());
        const root = spy(() => useQueryBuilder());
        inRoot(model, () => [
            group.probe(),
            root.probe(),
            h(
                QueryBuilder.Group,
                { nodeId: "g1" },
                {
                    default: () => [
                        inner.probe(),
                        h(
                            QueryBuilder.Rule,
                            { nodeId: "r3" },
                            { default: () => rule.probe() },
                        ),
                    ],
                },
            ),
        ]);
        await flush();
        expect(group.seen.current?.state.value).toMatchObject({
            nodeId: "root",
            level: 1,
            path: "/",
        });
        expect(inner.seen.current?.state.value).toMatchObject({
            nodeId: "g1",
            level: 2,
            path: "/2",
            combinator: "or",
        });
        expect(rule.seen.current?.state.value).toMatchObject({
            nodeId: "r3",
            path: "/2/0",
        });
        expect(root.seen.current?.model).toBe(model);
        expect(root.seen.current?.engine.get("active-node-id")).toBe("root");
    });

    it("take a ref or a getter for the node", async () => {
        const model = modelOf();
        const id = ref("r1");
        const byRef = spy(() => useRuleValue(id));
        const byGetter = spy(() => useRuleField(() => id.value));
        inRoot(model, () => [byRef.probe(), byGetter.probe()]);
        await flush();
        expect(byRef.seen.current?.state.value.value).toBe("Ada");
        id.value = "r2";
        await flush();
        expect(byRef.seen.current?.state.value.value).toBe(30);
        expect(byGetter.seen.current?.state.value.field).toBe("age");
    });

    it("throw outside a root", () => {
        const rule = spy(() => useRule("r1"));
        expect(() => mount(rule.probe)).toThrow(/inside QueryBuilder.Root/);
    });
});

describe("a node taken out", () => {
    it("tells a composable given its id, which then shows it gone", async () => {
        const model = modelOf();
        const value = spy(() => useRuleValue("r2"));
        const field = spy(() => useRuleField("r2"));
        const operator = spy(() => useRuleOperator("r2"));
        inRoot(model, () => [value.probe(), field.probe(), operator.probe()]);
        await flush();
        expect(value.seen.current?.state.value.value).toBe(30);
        model.run("node.remove", { nodeId: "r2" });
        await flush();
        expect(value.seen.current?.state.value).toMatchObject({
            value: null,
            editor: "none",
        });
        // its option lists are empty, never undefined: an app's `v-for` keeps working
        expect(field.seen.current?.state.value.fields).toEqual([]);
        expect(operator.seen.current?.state.value.operators).toEqual([]);
    });
});

describe("the props of a control", () => {
    it("hold no absent attribute, which `v-bind` would set over the app's own", async () => {
        const model = modelOf();
        const value = spy(() => useRuleValue("r3"));
        inRoot(model, () => value.probe());
        await flush();
        const props = value.seen.current?.props.value ?? {};
        expect(Object.values(props)).not.toContain(undefined);
        expect("role" in props).toBe(false);
    });
});
