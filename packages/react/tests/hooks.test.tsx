// The part hooks (D10): each control's state and its command, on the app's own elements.
import { act, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
    type ControlResult,
    QueryBuilder,
    type RuleValueState,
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

/** Renders `hook` and keeps what it gave last in `seen.current`. */
function Probe<R>(props: { hook: () => R; seen: { current: R | undefined } }) {
    props.seen.current = props.hook();
    return null;
}

function spy<R>(hook: () => R) {
    const seen: { current: R | undefined } = { current: undefined };
    return { seen, probe: <Probe hook={hook} seen={seen} /> };
}

describe("the part hooks", () => {
    it("give each control's state and run its command", () => {
        const model = modelOf();
        const field = spy(() => useRuleField("r2"));
        const operator = spy(() => useRuleOperator("r2"));
        const value = spy(() => useRuleValue("r2"));
        const source = spy(() => useRuleValueSource("r2"));
        const combinator = spy(() => useGroupCombinator("g1"));
        render(
            <QueryBuilder.Root model={model}>
                {field.probe}
                {operator.probe}
                {value.probe}
                {source.probe}
                {combinator.probe}
            </QueryBuilder.Root>,
        );
        expect(field.seen.current?.state).toMatchObject({
            field: "age",
            fields: ["name", "age", "member", "country"],
            disabled: false,
        });
        expect(operator.seen.current?.state.operators).toContain("between");
        expect(value.seen.current?.state).toMatchObject({
            value: 30,
            editor: "number",
            arity: 1,
            valueSource: "value",
        });
        expect(value.seen.current?.props).toMatchObject({
            "data-query-builder-part": "value",
            "data-node-id": "r2",
            disabled: false,
            "aria-invalid": false,
        });
        expect(source.seen.current?.state.valueSources).toEqual([
            "value",
            "field",
        ]);
        act(() => operator.seen.current?.set("between"));
        const between = value.seen.current as ControlResult<
            RuleValueState,
            unknown
        >;
        expect(between.state).toMatchObject({ arity: 2, value: [0, 0] });
        act(() => between.set([18, 65]));
        expect(model.get("node-by", { id: "r2" })).toMatchObject({
            value: [18, 65],
        });
        act(() => source.seen.current?.set("field"));
        expect(value.seen.current?.state).toMatchObject({
            valueSource: "field",
            editor: "select",
        });
        act(() => field.seen.current?.set("name"));
        expect(operator.seen.current?.state.operator).toBe("=");
        act(() => combinator.seen.current?.set("and"));
        expect(combinator.seen.current?.state.combinator).toBe("and");
    });

    it("read the enclosing node, else the root group", () => {
        const model = modelOf();
        const group = spy(() => useGroup());
        const inner = spy(() => useGroup());
        const rule = spy(() => useRule());
        const root = spy(() => useQueryBuilder());
        render(
            <QueryBuilder.Root model={model}>
                {group.probe}
                {root.probe}
                <QueryBuilder.Group nodeId="g1">
                    {inner.probe}
                    <QueryBuilder.Rule nodeId="r3">
                        {rule.probe}
                    </QueryBuilder.Rule>
                </QueryBuilder.Group>
            </QueryBuilder.Root>,
        );
        expect(group.seen.current?.state).toMatchObject({
            nodeId: "root",
            level: 1,
            path: "/",
        });
        expect(inner.seen.current?.state).toMatchObject({
            nodeId: "g1",
            level: 2,
            path: "/2",
            combinator: "or",
        });
        expect(rule.seen.current?.state).toMatchObject({
            nodeId: "r3",
            path: "/2/0",
        });
        expect(root.seen.current?.model).toBe(model);
        expect(root.seen.current?.engine.get("active-node-id")).toBe("root");
    });

    it("throw outside a root", () => {
        const rule = spy(() => useRule("r1"));
        expect(() => render(rule.probe)).toThrow(/inside QueryBuilder.Root/);
    });
});

describe("a node taken out", () => {
    it("tells a part hook given its id, which then shows it gone", () => {
        const model = modelOf();
        const value = spy(() => useRuleValue("r2"));
        const field = spy(() => useRuleField("r2"));
        const operator = spy(() => useRuleOperator("r2"));
        render(
            <QueryBuilder.Root model={model}>
                {value.probe}
                {field.probe}
                {operator.probe}
            </QueryBuilder.Root>,
        );
        expect(value.seen.current?.state.value).toBe(30);
        act(() => {
            model.run("node.remove", { nodeId: "r2" });
        });
        expect(value.seen.current?.state).toMatchObject({
            value: null,
            editor: "none",
        });
        // its option lists are empty, never undefined: an app's `.map` keeps working
        expect(field.seen.current?.state.fields).toEqual([]);
        expect(operator.seen.current?.state.operators).toEqual([]);
    });
});
