// Drag and drop through the engine (`dragAndDrop()`), by pointer and by keyboard, and the drop
// indicator. jsdom's layout is faked in setup.ts: a 20 px row per node in document order.
import { act, fireEvent, render } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { dragAndDrop } from "../src/drag-and-drop";
import { App, modelOf, part } from "./query-builder";
import { ROW } from "./setup";

let queued: FrameRequestCallback[] = [];
const frames = () =>
    act(() => {
        const run = queued;
        queued = [];
        for (const callback of run) callback(0);
    });
beforeEach(() => {
    queued = [];
    window.requestAnimationFrame = (callback) => queued.push(callback);
    window.cancelAnimationFrame = () => {};
});

const FEATURES = [dragAndDrop()];

function pointer(type: string, target: Element, row: number) {
    const event = new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        pointerId: 1,
        isPrimary: true,
        button: 0,
        clientX: 100,
        clientY: row * ROW,
    });
    act(() => {
        target.dispatchEvent(event);
    });
}

const ids = (model: ReturnType<typeof modelOf>, groupId: string) =>
    model.get("group-children-ids-by", { groupId });

describe("drag and drop", () => {
    it("drags a rule by its handle, shows the drop indicator and moves it at the drop", () => {
        const model = modelOf();
        render(<App model={model} features={FEATURES} />);
        // rows: root 0, r1 1, r2 2, g1 3, r3 4
        pointer("pointerdown", part("handle", "r1"), 1.5);
        pointer("pointermove", part("root"), 2.8);
        frames();
        expect(part("root").hasAttribute("data-dragging")).toBe(true);
        expect(part("rule", "r1").hasAttribute("data-dragging")).toBe(true);
        const indicator = part("drop-indicator", "r2");
        expect(indicator.getAttribute("data-position")).toBe("after");
        expect(
            document.querySelectorAll(
                '[data-query-builder-part="drop-indicator"]',
            ),
        ).toHaveLength(1);
        pointer("pointerup", part("root"), 2.8);
        expect(ids(model, "root")).toEqual(["r2", "r1", "g1"]);
        expect(
            document.querySelector(
                '[data-query-builder-part="drop-indicator"]',
            ),
        ).toBeNull();
        expect(part("root").hasAttribute("data-dragging")).toBe(false);
    });

    it("moves a rule into a group by keyboard: Space grabs, the arrows move, Enter drops", () => {
        const model = modelOf();
        render(<App model={model} features={FEATURES} />);
        const handle = part("handle", "r1");
        act(() => handle.focus());
        const press = (key: string) =>
            fireEvent.keyDown(document.activeElement as Element, { key });
        press(" ");
        expect(part("rule", "r1").hasAttribute("data-dragging")).toBe(true);
        press("ArrowDown");
        press("ArrowDown");
        expect(part("rules", "g1").hasAttribute("data-drop-target")).toBe(true);
        expect(part("drop-indicator", "g1").getAttribute("data-position")).toBe(
            "inside",
        );
        press("Enter");
        expect(ids(model, "g1")).toEqual(["r1", "r3"]);
        expect(document.activeElement).toBe(part("handle", "r1"));
    });

    it("cancels a keyboard move with Escape: nothing is committed", () => {
        const model = modelOf();
        render(<App model={model} features={FEATURES} />);
        act(() => part("handle", "r1").focus());
        const press = (key: string) =>
            fireEvent.keyDown(document.activeElement as Element, { key });
        press(" ");
        press("ArrowDown");
        press("Escape");
        expect(ids(model, "root")).toEqual(["r1", "r2", "g1"]);
        expect(part("rule", "r1").hasAttribute("data-dragging")).toBe(false);
    });
});
