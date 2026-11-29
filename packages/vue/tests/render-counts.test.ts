// Render-count gates (H1, H5, D5), packages/react's in Vue, the slots a template's (stable): typing
// in one rule's value re-renders that rule's value control only, never its other controls, its
// siblings or its ancestors; adding or removing a rule renders no sibling.
import { fireEvent } from "@testing-library/dom";
import { describe, expect, it } from "vitest";
import { flat, modelOf, mountApp, part } from "./query-builder";
import { COUNTER, countRenders, flush } from "./render-counter";

const mixins = [COUNTER];

describe("H1: an edit of one rule's value", () => {
    it("re-renders that rule's value control only, in a 1,000-rule query", async () => {
        const model = modelOf(flat(1000));
        mountApp({ model }, { mixins });
        await flush();
        const input = part("value", "r500") as HTMLInputElement;
        const count = await countRenders(() => {
            input.value = "typed";
            fireEvent.input(input);
        });
        expect(input.value).toBe("typed");
        expect(model.get("node-by", { id: "r500" })).toMatchObject({
            value: "typed",
        });
        expect(count.byName).toEqual({ ValueInput: 1 });
    });

    it("re-renders no ancestor group for an edit deep inside", async () => {
        const model = modelOf();
        mountApp({ model }, { mixins });
        await flush();
        const count = await countRenders(() => {
            model.run("rule.set-value", { ruleId: "r3", value: false });
        });
        expect(count.byName).toEqual({ ValueInput: 1 });
    });

    it("re-renders the rule element too when the edit changes its validity", async () => {
        const model = modelOf();
        mountApp({ model }, { mixins });
        await flush();
        const count = await countRenders(() => {
            model.run("rule.set-value", { ruleId: "r1", value: "" });
        });
        expect(part("rule", "r1").hasAttribute("data-invalid")).toBe(true);
        expect(count.byName).toEqual({ QueryBuilderRule: 1, ValueInput: 1 });
    });
});

describe("H5: adding and removing a rule", () => {
    it("renders the new rule and its group's list, no sibling", async () => {
        const model = modelOf(flat(100));
        mountApp({ model }, { mixins });
        await flush();
        const count = await countRenders(() => {
            model.run("rule.add", { groupId: "root" });
        });
        expect(
            document.querySelectorAll('[data-query-builder-part="rule"]'),
        ).toHaveLength(101);
        // the list, and the new child's item, rule and controls: once each
        expect(count.byName).toEqual({
            QueryBuilderRules: 1,
            QueryBuilderItem: 1,
            AppRule: 1,
            QueryBuilderRule: 1,
            QueryBuilderHandle: 1,
            FieldSelect: 1,
            OperatorSelect: 1,
            ValueInput: 1,
            QueryBuilderDropIndicator: 1,
        });
    });

    it("renders no sibling when the last rule goes", async () => {
        const model = modelOf(flat(100));
        mountApp({ model }, { mixins });
        await flush();
        const count = await countRenders(() => {
            model.run("node.remove", { nodeId: "r99" });
        });
        expect(count.byName).toEqual({ QueryBuilderRules: 1 });
    });

    it("re-renders only the rule elements whose place changed when one before them goes", async () => {
        const model = modelOf(flat(5));
        mountApp({ model }, { mixins });
        await flush();
        const count = await countRenders(() => {
            model.run("node.remove", { nodeId: "r1" });
        });
        // r2, r3 and r4 moved up: their element carries the new path, their controls do not render
        expect(count.byName).toEqual({
            QueryBuilderRules: 1,
            QueryBuilderRule: 3,
        });
        expect(part("rule", "r2").getAttribute("data-query-builder-path")).toBe(
            "/1",
        );
    });
});
