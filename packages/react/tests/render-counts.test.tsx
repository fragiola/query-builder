// Render-count gates (H1, H5, D5), with a stable children function: typing in one rule's value
// re-renders that rule's value control only, never its other controls, its siblings or its
// ancestors; adding or removing a rule renders no sibling.
import { act, fireEvent, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App, flat, modelOf, part } from "./query-builder";
import { countRenders } from "./render-counter";

describe("H1: an edit of one rule's value", () => {
    it("re-renders that rule's value control only, in a 1,000-rule query", () => {
        const model = modelOf(flat(1000));
        render(<App model={model} />);
        const input = part("value", "r500") as HTMLInputElement;
        const count = countRenders(() => {
            fireEvent.change(input, { target: { value: "typed" } });
        });
        expect(input.value).toBe("typed");
        expect(count.byName).toEqual({ ValueInput: 1 });
    });

    it("re-renders no ancestor group for an edit deep inside", () => {
        const model = modelOf();
        render(<App model={model} />);
        const count = countRenders(() => {
            act(() => {
                model.run("rule.set-value", { ruleId: "r3", value: false });
            });
        });
        expect(count.byName).toEqual({ ValueInput: 1 });
    });

    it("re-renders the rule element too when the edit changes its validity", () => {
        const model = modelOf();
        render(<App model={model} />);
        const count = countRenders(() => {
            act(() => {
                model.run("rule.set-value", { ruleId: "r1", value: "" });
            });
        });
        expect(part("rule", "r1").hasAttribute("data-invalid")).toBe(true);
        expect(count.byName).toEqual({ Rule: 1, ValueInput: 1 });
    });
});

describe("H5: adding and removing a rule", () => {
    it("renders the new rule and its group's list, no sibling", () => {
        const model = modelOf(flat(100));
        render(<App model={model} />);
        const count = countRenders(() => {
            act(() => {
                model.run("rule.add", { groupId: "root" });
            });
        });
        expect(
            document.querySelectorAll('[data-query-builder-part="rule"]'),
        ).toHaveLength(101);
        // the list, and the new child's item, rule and controls: once each
        expect(count.byName).toEqual({
            Rules: 1,
            Item: 1,
            MemoCall: 1,
            AppRule: 1,
            Rule: 1,
            Handle: 1,
            FieldSelect: 1,
            OperatorSelect: 1,
            ValueInput: 1,
            DropIndicator: 1,
        });
    });

    it("renders no sibling when the last rule goes", () => {
        const model = modelOf(flat(100));
        render(<App model={model} />);
        const count = countRenders(() => {
            act(() => {
                model.run("node.remove", { nodeId: "r99" });
            });
        });
        expect(count.byName).toEqual({ Rules: 1 });
    });

    it("re-renders only the rule elements whose place changed when one before them goes", () => {
        const model = modelOf(flat(5));
        render(<App model={model} />);
        const count = countRenders(() => {
            act(() => {
                model.run("node.remove", { nodeId: "r1" });
            });
        });
        // r2, r3 and r4 moved up: their element carries the new path, their controls do not render
        expect(count.byName).toEqual({ Rules: 1, Rule: 3 });
        expect(part("rule", "r2").getAttribute("data-query-builder-path")).toBe(
            "/1",
        );
    });
});
