// `QueryBuilder.Empty` (Epic #26, Issue #25): a group's empty state, rendered only while the group
// has no children, beside the list (never in it), with its part attributes, a nested group's by
// `nodeId`, the `render` prop, the focus on the new rule after adding from it, and render counts.
import { act, fireEvent, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { QueryBuilder } from "../src/index";
import { App, flat, modelOf, part } from "./query-builder";
import { countRenders } from "./render-counter";

const empties = () =>
    document.querySelectorAll('[data-query-builder-part="empty"]');

describe("QueryBuilder.Empty", () => {
    it("renders its children only while its group is empty", () => {
        const model = modelOf(flat(1));
        render(<App model={model} />);
        expect(empties()).toHaveLength(0);
        act(() => {
            model.run("node.remove", { nodeId: "r0" });
        });
        const empty = part("empty", "root");
        expect(empty.textContent).toBe("No rules. Add rule");
        act(() => {
            model.run("rule.add", { groupId: "root" });
        });
        expect(empties()).toHaveLength(0);
    });

    it("carries its part attributes, and sits beside the list, never in it", () => {
        const model = modelOf(flat(0));
        model.run("node.set-disabled", { nodeId: "root", disabled: true });
        render(<App model={model} />);
        const empty = part("empty", "root");
        expect(empty.getAttribute("data-query-builder-path")).toBe("/");
        expect(empty.getAttribute("data-node-id")).toBe("root");
        expect(empty.hasAttribute("data-disabled")).toBe(true);
        expect(empty.hasAttribute("role")).toBe(false);
        expect(empty.closest('[role="list"]')).toBeNull();
        expect(empty.parentElement).toBe(part("group", "root"));
    });

    it("targets a nested group by nodeId, or the enclosing group", () => {
        const model = modelOf();
        render(
            <QueryBuilder.Root model={model}>
                <QueryBuilder.Group>
                    <QueryBuilder.Empty nodeId="g1">
                        g1 is empty
                    </QueryBuilder.Empty>
                    <QueryBuilder.Empty>the root is empty</QueryBuilder.Empty>
                </QueryBuilder.Group>
            </QueryBuilder.Root>,
        );
        expect(empties()).toHaveLength(0);
        act(() => {
            model.run("node.remove", { nodeId: "r3" });
        });
        expect(part("empty", "g1").textContent).toBe("g1 is empty");
        expect(empties()).toHaveLength(1);
    });

    it("respects render, className and style functions of its state", () => {
        const model = modelOf(flat(0));
        render(
            <QueryBuilder.Root model={model}>
                <QueryBuilder.Empty
                    render={<section />}
                    className={(state) => `empty-${state.nodeId}`}
                >
                    Nothing yet
                </QueryBuilder.Empty>
            </QueryBuilder.Root>,
        );
        const empty = part("empty", "root");
        expect(empty.tagName).toBe("SECTION");
        expect(empty.className).toBe("empty-root");
        expect(empty.textContent).toBe("Nothing yet");
    });

    it("hands the focus to the new rule's handle after adding from it", () => {
        render(<App model={modelOf(flat(0))} />);
        const add = part("empty", "root").querySelector("button");
        act(() => add?.focus());
        act(() => {
            fireEvent.click(add as HTMLButtonElement);
        });
        expect(empties()).toHaveLength(0);
        const handle = document.activeElement;
        expect(handle?.getAttribute("data-query-builder-part")).toBe("handle");
        expect(handle?.getAttribute("data-node-id")).toBe("new1");
    });
});

describe("QueryBuilder.Empty render counts", () => {
    it("renders 0 times for a second rule, a removal of one of two and an edit", () => {
        const model = modelOf(flat(1));
        render(<App model={model} />);
        for (const step of [
            () => model.run("rule.add", { groupId: "root" }),
            () => model.run("rule.set-value", { ruleId: "r0", value: "x" }),
            () => model.run("node.remove", { nodeId: "r0" }),
        ]) {
            const count = countRenders(() => act(() => void step()));
            expect(count.byName.Empty).toBeUndefined();
            expect(count.byName.AppEmpty).toBeUndefined();
        }
    });

    it("renders once for the empty to non-empty transition, and back", () => {
        const model = modelOf(flat(0));
        render(<App model={model} />);
        const added = countRenders(() =>
            act(() => void model.run("rule.add", { groupId: "root" })),
        );
        expect(added.byName.Empty).toBe(1);
        const removed = countRenders(() =>
            act(() => void model.run("node.remove", { nodeId: "new1" })),
        );
        expect(removed.byName.Empty).toBe(1);
        expect(removed.byName.AppEmpty).toBe(1);
    });
});
