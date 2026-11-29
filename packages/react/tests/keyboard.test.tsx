// The structure's keyboard through the engine (D8): one tab stop over the handles, the arrows,
// Home and End, and the focus after an add and a removal.

import type { QueryBuilderModel } from "@fragiola/query-builder";
import { act, fireEvent, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { QueryBuilder } from "../src/index";
import { App, modelOf, part, renderChild } from "./query-builder";

const focused = () => document.activeElement?.getAttribute("data-node-id");

describe("the structure's keyboard", () => {
    it("has one tab stop, the root's handle at first, then the node last focused", () => {
        render(<App model={modelOf()} />);
        const stops = document.querySelectorAll(
            '[data-query-builder-part="handle"][tabindex="0"]',
        );
        expect(stops).toHaveLength(1);
        expect(stops[0]?.getAttribute("data-node-id")).toBe("root");
        act(() => part("handle", "r2").focus());
        expect(part("handle", "r2").getAttribute("tabindex")).toBe("0");
        expect(part("handle", "root").getAttribute("tabindex")).toBe("-1");
    });

    it("moves through the nodes in document order", () => {
        render(<App model={modelOf()} />);
        act(() => part("handle", "root").focus());
        const press = (key: string) =>
            fireEvent.keyDown(document.activeElement as Element, { key });
        press("ArrowDown");
        expect(focused()).toBe("r1");
        press("End");
        expect(focused()).toBe("r3");
        press("ArrowLeft");
        expect(focused()).toBe("g1");
        press("ArrowRight");
        expect(focused()).toBe("r3");
        press("Home");
        expect(focused()).toBe("root");
        press("ArrowUp");
        expect(focused()).toBe("root");
    });

    it("focuses a new node's handle after an add, and the next sibling after a removal", () => {
        const model = modelOf();
        render(<App model={model} />);
        act(() => part("handle", "r1").focus());
        act(() => {
            model.run("rule.add", { groupId: "root", index: 1 });
        });
        expect(focused()).toBe("new1");
        act(() => {
            model.run("node.remove", { nodeId: "new1" });
        });
        expect(focused()).toBe("r2");
    });

    it("keeps the focus in a value input while typing a long value", () => {
        const model = modelOf();
        render(<App model={model} />);
        const input = part("value", "r1") as HTMLInputElement;
        act(() => input.focus());
        let typed = "";
        for (const letter of "a long value typed letter by letter") {
            typed += letter;
            fireEvent.change(document.activeElement as Element, {
                target: { value: typed },
            });
        }
        expect(document.activeElement).toBe(input);
        expect(model.get("node-by", { id: "r1" })).toMatchObject({
            value: typed,
        });
    });
});

/** A query builder whose children the app may hide (a collapsed group), and a button outside it. */
function Collapsible(props: { model: QueryBuilderModel; open: boolean }) {
    return (
        <>
            <QueryBuilder.Root model={props.model}>
                <QueryBuilder.Group>
                    {props.open ? (
                        <QueryBuilder.Rules>{renderChild}</QueryBuilder.Rules>
                    ) : null}
                </QueryBuilder.Group>
            </QueryBuilder.Root>
            <button type="button">Outside</button>
        </>
    );
}

describe("the focus of a handle that unmounts", () => {
    it("is not taken back by a later mount of the same node", async () => {
        const model = modelOf();
        const view = render(<Collapsible model={model} open />);
        act(() => part("handle", "r1").focus());
        view.rerender(<Collapsible model={model} open={false} />);
        const outside = document.querySelector(
            "button:not([data-query-builder-part])",
        ) as HTMLButtonElement;
        act(() => outside.focus());
        await Promise.resolve();
        view.rerender(<Collapsible model={model} open />);
        expect(document.activeElement).toBe(outside);
    });

    it("spells the tab stop React's way: no warning", () => {
        const errors = vi.spyOn(console, "error").mockImplementation(() => {});
        render(<App model={modelOf()} />);
        expect(errors).not.toHaveBeenCalled();
        errors.mockRestore();
    });
});
