// Drag and drop through the engine (`dragAndDrop()`), by pointer and by keyboard, and the drop
// indicator. jsdom's layout is faked in setup.ts: a 20 px row per node in document order.
import { fireEvent } from "@testing-library/dom";
import { beforeEach, describe, expect, it } from "vitest";
import { dragAndDrop } from "../drag-and-drop/public-api";
import { modelOf, mountApp, part, settle } from "./query-builder";
import { ROW } from "./setup";

let queued: FrameRequestCallback[] = [];
const frames = async () => {
    const run = queued;
    queued = [];
    for (const callback of run) callback(0);
    await settle();
};
beforeEach(() => {
    queued = [];
    window.requestAnimationFrame = (callback) => queued.push(callback);
    window.cancelAnimationFrame = () => {};
});

const FEATURES = [dragAndDrop()];

async function pointer(type: string, target: Element, row: number) {
    target.dispatchEvent(
        new PointerEvent(type, {
            bubbles: true,
            cancelable: true,
            pointerId: 1,
            isPrimary: true,
            button: 0,
            clientX: 100,
            clientY: row * ROW,
        }),
    );
    await settle();
}

const ids = (model: ReturnType<typeof modelOf>, groupId: string) =>
    model.get("group-children-ids-by", { groupId });

const press = async (key: string) => {
    fireEvent.keyDown(document.activeElement as Element, { key });
    await settle();
};

const indicators = () =>
    document.querySelectorAll('[data-query-builder-part="drop-indicator"]');

describe("drag and drop", () => {
    it("drags a rule by its handle, shows the drop indicator and moves it at the drop", async () => {
        const model = modelOf();
        await mountApp({ model, features: FEATURES });
        // rows: root 0, r1 1, r2 2, g1 3, r3 4
        await pointer("pointerdown", part("handle", "r1"), 1.5);
        await pointer("pointermove", part("root"), 2.8);
        await frames();
        expect(part("root").hasAttribute("data-dragging")).toBe(true);
        expect(part("rule", "r1").hasAttribute("data-dragging")).toBe(true);
        const indicator = part("drop-indicator", "r2");
        expect(indicator.getAttribute("data-position")).toBe("after");
        expect(indicator.getAttribute("aria-hidden")).toBe("true");
        expect(indicators()).toHaveLength(1);
        await pointer("pointerup", part("root"), 2.8);
        expect(ids(model, "root")).toEqual(["r2", "r1", "g1"]);
        expect(indicators()).toHaveLength(0);
        expect(part("root").hasAttribute("data-dragging")).toBe(false);
    });

    it("moves a rule into a group by keyboard: Space grabs, the arrows move, Enter drops", async () => {
        const model = modelOf();
        await mountApp({ model, features: FEATURES });
        part("handle", "r1").focus();
        await press(" ");
        expect(part("rule", "r1").hasAttribute("data-dragging")).toBe(true);
        await press("ArrowDown");
        await press("ArrowDown");
        expect(part("rules", "g1").hasAttribute("data-drop-target")).toBe(true);
        expect(part("drop-indicator", "g1").getAttribute("data-position")).toBe(
            "inside",
        );
        await press("Enter");
        expect(ids(model, "g1")).toEqual(["r1", "r3"]);
        // its handle is a new element in g1, and took the focus back
        expect(document.activeElement).toBe(part("handle", "r1"));
    });

    it("keeps the focus on a handle moved up among its siblings", async () => {
        const model = modelOf();
        await mountApp({ model, features: FEATURES });
        part("handle", "r2").focus();
        await press(" ");
        await press("ArrowUp");
        await press("Enter");
        expect(ids(model, "root")).toEqual(["r2", "r1", "g1"]);
        expect(document.activeElement).toBe(part("handle", "r2"));
    });

    it("cancels a keyboard move with Escape: nothing is committed", async () => {
        const model = modelOf();
        await mountApp({ model, features: FEATURES });
        part("handle", "r1").focus();
        await press(" ");
        await press("ArrowDown");
        await press("Escape");
        expect(ids(model, "root")).toEqual(["r1", "r2", "g1"]);
        expect(part("rule", "r1").hasAttribute("data-dragging")).toBe(false);
        expect(indicators()).toHaveLength(0);
    });
});
