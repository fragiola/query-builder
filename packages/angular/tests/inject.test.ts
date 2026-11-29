// The injection functions (D10): each control's state and its command, the enclosing node by
// default, a value or a getter for another one, and the root's model and engine.
import {
    ChangeDetectionStrategy,
    Component,
    input,
    signal,
} from "@angular/core";
import { describe, expect, it } from "vitest";
import {
    type Announcement,
    injectGroup,
    injectGroupCombinator,
    injectQueryBuilder,
    injectRule,
    injectRuleField,
    injectRuleOperator,
    injectRuleValue,
    injectRuleValueSource,
    QUERY_BUILDER,
    type QueryBuilderModel,
} from "../src/public-api";
import { modelOf, mountApp, settle } from "./query-builder";

/** What the probes injected, by name. */
const probes: Record<string, unknown> = {};

@Component({
    selector: "controls-probe",
    template: "",
})
class ControlsProbe {
    readonly field = injectRuleField("r2");
    readonly operator = injectRuleOperator("r2");
    readonly value = injectRuleValue("r2");
    readonly source = injectRuleValueSource("r2");
    readonly combinator = injectGroupCombinator("g1");
    constructor() {
        probes.controls = this;
    }
}

@Component({ selector: "node-probe", template: "" })
class NodeProbe {
    readonly group = injectGroup();
    readonly rule = injectRule();
    readonly root = injectQueryBuilder();
    readonly name = input.required<string>();
    constructor() {
        queueMicrotask(() => {
            probes[this.name()] = this;
        });
    }
}

@Component({ selector: "getter-probe", template: "" })
class GetterProbe {
    readonly id = signal("r1");
    readonly value = injectRuleValue(() => this.id());
    constructor() {
        probes.getter = this;
    }
}

@Component({
    selector: "probe-app",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER, ControlsProbe, NodeProbe, GetterProbe],
    template: `<div [queryBuilderRoot]="model()" (announce)="announced.push($event)">
        <controls-probe />
        <getter-probe />
        <node-probe name="top" />
        <div [queryBuilderGroup]="'g1'">
            <node-probe name="inner" />
            <div [queryBuilderRule]="'r3'"><node-probe name="rule" /></div>
        </div>
    </div>`,
})
class ProbeApp {
    readonly model = input.required<QueryBuilderModel>();
    readonly announced: Announcement[] = [];
}

type Probe<K extends "controls" | "getter"> = K extends "controls"
    ? ControlsProbe
    : GetterProbe;
const probe = <K extends "controls" | "getter">(name: K) =>
    probes[name] as Probe<K>;
const node = (name: string) => probes[name] as NodeProbe;

describe("the injection functions", () => {
    it("give each control's state, its props, and run its command", async () => {
        const model = modelOf();
        await mountApp({ model }, ProbeApp);
        const { field, operator, value, source, combinator } =
            probe("controls");
        expect(field.state()).toMatchObject({
            field: "age",
            fields: ["name", "age", "member", "country"],
            disabled: false,
        });
        expect(operator.state().operators).toContain("between");
        expect(value.state()).toMatchObject({
            value: 30,
            editor: "number",
            arity: 1,
            valueSource: "value",
        });
        expect(value.props()).toEqual({
            "data-query-builder-part": "value",
            "data-node-id": "r2",
            "aria-invalid": "false",
        });
        expect(source.state().valueSources).toEqual(["value", "field"]);
        operator.set("between");
        await settle();
        expect(value.state()).toMatchObject({ arity: 2, value: [0, 0] });
        value.set([18, 65]);
        expect(model.get("node-by", { id: "r2" })).toMatchObject({
            value: [18, 65],
        });
        source.set("field");
        await settle();
        expect(value.state()).toMatchObject({
            valueSource: "field",
            editor: "select",
        });
        field.set("name");
        await settle();
        expect(operator.state().operator).toBe("=");
        combinator.set("and");
        await settle();
        expect(combinator.state().combinator).toBe("and");
        model.run("node.set-disabled", { nodeId: "r2", disabled: true });
        await settle();
        expect(value.props()).toMatchObject({ disabled: "" });
    });

    it("read the enclosing node, else the root group, and the root's model and engine", async () => {
        const model = modelOf();
        await mountApp({ model }, ProbeApp);
        await settle();
        expect(node("top").group.state()).toMatchObject({
            nodeId: "root",
            level: 1,
            path: "/",
        });
        expect(node("inner").group.state()).toMatchObject({
            nodeId: "g1",
            level: 2,
            path: "/2",
            combinator: "or",
        });
        expect(node("rule").rule.state()).toMatchObject({
            nodeId: "r3",
            path: "/2/0",
        });
        expect(node("top").root.model()).toBe(model);
        expect(node("top").root.engine().get("active-node-id")).toBe("root");
    });

    it("take a getter for the node", async () => {
        await mountApp({ model: modelOf() }, ProbeApp);
        const getter = probe("getter");
        expect(getter.value.state().value).toBe("Ada");
        getter.id.set("r2");
        expect(getter.value.state().value).toBe(30);
    });

    it("show a node taken out as gone, with empty option lists", async () => {
        const model = modelOf();
        await mountApp({ model }, ProbeApp);
        const { field, value, operator } = probe("controls");
        model.run("node.remove", { nodeId: "r2" });
        await settle();
        expect(value.state()).toMatchObject({ value: null, editor: "none" });
        expect(field.state().fields).toEqual([]);
        expect(operator.state().operators).toEqual([]);
    });

    it("hold no absent attribute in a control's props", async () => {
        await mountApp({ model: modelOf() }, ProbeApp);
        const props = probe("controls").value.props();
        expect(Object.values(props)).not.toContain(undefined);
        expect("role" in props).toBe(false);
    });

    it("tell the root's (announce) what the engine announces", async () => {
        const model = modelOf();
        const fixture = await mountApp({ model }, ProbeApp);
        model.run("node.remove", { nodeId: "r1" });
        await settle();
        expect(
            fixture.componentInstance.announced.map(
                (announcement) => announcement.kind,
            ),
        ).toContain("node.remove");
    });
});
