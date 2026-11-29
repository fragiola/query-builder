// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { dragAndDrop } from "../../../src/features/drag-and-drop/index";
import {
    type Announcement,
    type QueryBuilderEngine,
    type QueryBuilderTypes,
    veto,
} from "../../../src/index";
import { key, type Mounted, mount } from "../../engine/harness";
import { modelOf } from "../../fixture";

/** The animation frames the root's window was asked for, run by `frames()`. */
let queued: FrameRequestCallback[] = [];
const frames = () => {
    const run = queued;
    queued = [];
    for (const callback of run) callback(0);
    return run.length;
};
beforeEach(() => {
    queued = [];
    window.requestAnimationFrame = (callback) => queued.push(callback);
    window.cancelAnimationFrame = (id) => {
        queued.splice(id - 1, 1, () => {});
    };
});

let mounted: Mounted | undefined;
afterEach(() => {
    mounted?.unmount();
    mounted = undefined;
});

function setup(
    model = modelOf(),
    options: Parameters<typeof dragAndDrop>[0] = {},
) {
    mounted = mount(model, [dragAndDrop(options)]);
    const engine = mounted.engine as unknown as QueryBuilderEngine<
        QueryBuilderTypes,
        [ReturnType<typeof dragAndDrop>]
    >;
    const heard: Announcement[] = [];
    engine.subscribe((announcement) => heard.push(announcement));
    return { ...mounted, engine, heard };
}

/** A pointer event at a row of the harness (20 px rows) and a fraction of it. */
function pointer(
    type: string,
    target: Element,
    row: number,
    init: PointerEventInit = {},
) {
    const event = new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        pointerId: 1,
        isPrimary: true,
        button: 0,
        clientX: 200,
        clientY: row * 20,
        ...init,
    });
    target.dispatchEvent(event);
    return event;
}

/** Drags a node's handle to a row (a fraction of 20 px rows), frame by frame. */
function dragTo(
    m: ReturnType<typeof setup>,
    nodeId: string,
    rows: number[],
    init: PointerEventInit = {},
) {
    const handle = m.part("handle", nodeId);
    pointer("pointerdown", handle, 0.5);
    for (const row of rows) {
        pointer("pointermove", m.root, row, init);
        frames();
    }
}

// rows of the small query: root 0-5 (its own row 0), r1 1, r2 2, g1 3-5 (its row 3), r3 4
describe("pointer drag and drop", () => {
    it("drops before and after a rule, and inside a group, with one command at the drop", () => {
        const m = setup();
        const commits: string[] = [];
        m.model.subscribe((event) => commits.push(event.command));
        dragTo(m, "r1", [m.row("r2") + 0.8]);
        expect(m.engine.get("drag")).toMatchObject({
            nodeId: "r1",
            to: { groupId: "root", index: 1 },
            position: "after",
            targetId: "r2",
        });
        expect(commits).toEqual([]);
        pointer("pointerup", m.root, m.row("r2") + 0.8);
        expect(commits).toEqual(["node.move"]);
        expect(
            m.model.get("group-children-ids-by", { groupId: "root" }),
        ).toEqual(["r2", "r1", "g1"]);
        dragTo(m, "r1", [m.row("r3") + 0.2]);
        expect(m.engine.get("drag")?.position).toBe("before");
        pointer("pointerup", m.root, m.row("r3") + 0.2);
        expect(m.model.get("group-children-ids-by", { groupId: "g1" })).toEqual(
            ["r1", "r3"],
        );
        // a group's own row, past its top quarter: inside, at its end
        dragTo(m, "r2", [m.row("g1") + 0.9]);
        expect(m.engine.get("drag")).toMatchObject({
            position: "inside",
            to: { groupId: "g1", index: 2 },
        });
        pointer("pointerup", m.root, m.row("g1") + 0.9);
        expect(m.model.get("group-children-ids-by", { groupId: "g1" })).toEqual(
            ["r1", "r3", "r2"],
        );
        expect(m.engine.get("drag")).toBeNull();
    });

    it("starts from a press on what is inside a handle (its icon)", () => {
        const m = setup();
        const icon = document.createElement("span");
        m.part("handle", "r1").append(icon);
        pointer("pointerdown", icon, 0.5);
        pointer("pointermove", m.root, m.row("r2") + 0.8);
        frames();
        expect(m.engine.get("drag")).toMatchObject({ nodeId: "r1" });
        pointer("pointerup", m.root, m.row("r2") + 0.8);
    });

    it("marks the dragged node and the target group, and announces the steps as data", () => {
        const m = setup();
        dragTo(m, "r1", [m.row("r3") + 0.2]);
        expect(m.part("rule", "r1").hasAttribute("data-dragging")).toBe(true);
        expect(m.part("handle", "r1").hasAttribute("data-dragging")).toBe(true);
        expect(m.part("rules", "g1").hasAttribute("data-drop-target")).toBe(
            true,
        );
        pointer("pointerup", m.root, m.row("r3") + 0.2);
        expect(m.heard.map(({ kind }) => kind)).toEqual([
            "grab",
            "drag-over",
            "node.move",
            "drop",
        ]);
        expect(m.heard[1]).toEqual({
            kind: "drag-over",
            nodeId: "r1",
            to: { groupId: "g1", index: 0 },
        });
        expect(m.heard[3]).toEqual({
            kind: "drop",
            nodeId: "r1",
            to: { groupId: "g1", index: 0 },
        });
        expect(m.part("rule", "r1").hasAttribute("data-dragging")).toBe(false);
    });

    it("stays a press under the threshold, and takes only the primary button", () => {
        const m = setup();
        pointer("pointerdown", m.part("handle", "r1"), 0.5);
        pointer("pointermove", m.root, 0.55);
        expect(m.engine.get("drag")).toBeNull();
        pointer("pointerup", m.root, 0.55);
        pointer("pointerdown", m.part("handle", "r1"), 0.5, { button: 2 });
        pointer("pointermove", m.root, 3);
        expect(m.engine.get("drag")).toBeNull();
    });

    it("hides the indicator over a target a middleware vetoes, and drops nothing there", () => {
        const model = modelOf();
        model.use((ctx, next) =>
            ctx.command === "node.move" && ctx.payload.to.groupId === "g1"
                ? veto("not there")
                : next(),
        );
        const m = setup(model);
        dragTo(m, "r1", [4.2]);
        expect(m.engine.get("drag")).toMatchObject({
            to: null,
            targetId: null,
            position: null,
        });
        expect(m.part("rules", "g1").hasAttribute("data-drop-target")).toBe(
            false,
        );
        pointer("pointerup", m.root, 4.2);
        expect(m.model.get("group-children-ids-by", { groupId: "g1" })).toEqual(
            ["r3"],
        );
        expect(m.heard.at(-1)).toEqual({
            kind: "cancel",
            nodeId: "r1",
            to: null,
        });
    });

    it("refuses a drop into a disabled group and past maxLevels", () => {
        const disabled = modelOf();
        disabled.run("node.set-disabled", { nodeId: "g1", disabled: true });
        const m = setup(disabled);
        dragTo(m, "r1", [m.row("g1") + 0.9]);
        expect(m.engine.get("drag")).toMatchObject({ to: null });
        dragTo(m, "r1", [m.row("r3") + 0.2]);
        expect(m.engine.get("drag")).toMatchObject({ to: null });
        pointer("pointerup", m.root, m.row("r3") + 0.2);
        m.unmount();
        const deep = modelOf(undefined, { maxLevels: 2 });
        deep.run("group.add", { groupId: "root", id: "g2" });
        const n = setup(deep);
        // rows: root 0, r1 1, r2 2, g1 3, r3 4, g2 5
        dragTo(n, "g2", [3.5]);
        expect(n.engine.get("drag")?.to).toBeNull();
        dragTo(n, "g2", [1.2]);
        expect(n.engine.get("drag")?.to).toEqual({ groupId: "root", index: 0 });
    });

    it("cancels on Escape, pointercancel and a lost capture, with no commit", () => {
        const m = setup();
        const commits: string[] = [];
        m.model.subscribe((event) => commits.push(event.command));
        dragTo(m, "r1", [4.2]);
        expect(key(m.part("handle", "r1"), "Escape").defaultPrevented).toBe(
            true,
        );
        expect(m.engine.get("drag")).toBeNull();
        pointer("pointerup", m.root, 4.2);
        dragTo(m, "r1", [4.2]);
        pointer("pointercancel", m.root, 4.2);
        expect(m.engine.get("drag")).toBeNull();
        dragTo(m, "r1", [4.2]);
        m.root.dispatchEvent(
            new PointerEvent("lostpointercapture", { pointerId: 1 }),
        );
        expect(m.engine.get("drag")).toBeNull();
        expect(commits).toEqual([]);
    });

    it("copies with the copy modifier: node.clone at the target", () => {
        const m = setup(modelOf(), { copyKey: "altKey" });
        dragTo(m, "r1", [4.2], { altKey: true });
        expect(m.engine.get("drag")).toMatchObject({
            copy: true,
            to: { groupId: "g1", index: 0 },
        });
        pointer("pointerup", m.root, 4.2, { altKey: true });
        expect(
            m.model.get("group-children-ids-by", { groupId: "root" }),
        ).toEqual(["r1", "r2", "g1"]);
        expect(m.model.get("group-children-ids-by", { groupId: "g1" })).toEqual(
            ["id1", "r3"],
        );
    });

    it("never drags the root, a disabled node, or another pointer's moves", () => {
        const model = modelOf();
        model.run("node.set-disabled", { nodeId: "r2", disabled: true });
        const m = setup(model);
        dragTo(m, "root", [3]);
        expect(m.engine.get("drag")).toBeNull();
        dragTo(m, "r2", [3]);
        expect(m.engine.get("drag")).toBeNull();
        pointer("pointerdown", m.part("handle", "r1"), 0.5);
        pointer("pointermove", m.root, 4, { pointerId: 2 });
        expect(m.engine.get("drag")).toBeNull();
    });
});

describe("presses and drags that do not end on the root", () => {
    it("ends a press released outside the root at the next press: the next drag is its own", () => {
        const m = setup();
        pointer("pointerdown", m.part("handle", "r1"), 1.5);
        pointer("pointerdown", m.part("handle", "r2"), 2.5);
        pointer("pointermove", m.root, 4.2);
        frames();
        expect(m.engine.get("drag")?.nodeId).toBe("r2");
        pointer("pointerup", m.root, 4.2);
    });

    it("cancels a drag when the root detaches, and drags again once attached", () => {
        const m = setup();
        dragTo(m, "r1", [m.row("r3") + 0.2]);
        expect(m.engine.get("drag")).not.toBeNull();
        m.unmount();
        expect(m.engine.get("drag")).toBeNull();
        expect(m.heard.at(-1)).toMatchObject({ kind: "cancel", nodeId: "r1" });
        mounted = undefined;
        const again = setup(m.model);
        expect(again.engine.get("drag")).toBeNull();
        expect(again.engine.run("grab", { nodeId: "r2" }).ok).toBe(true);
    });
});

describe("H6: a drag frame on a 500-rule query", () => {
    it("reads no layout after the start, and works out the target once a frame", async () => {
        const { bigQuery } = await import("../../fixture");
        const m = setup(modelOf(bigQuery(500, 5)));
        pointer("pointerdown", m.part("handle", "r1"), 1.5);
        pointer("pointermove", m.root, 3);
        const atStart = m.reads.count;
        expect(atStart).toBe(505);
        expect(frames()).toBe(1);
        for (let i = 0; i < 50; i++) {
            pointer("pointermove", m.root, 3 + i / 10);
            pointer("pointermove", m.root, 3 + i / 10 + 0.05);
            expect(queued).toHaveLength(1);
            frames();
        }
        expect(m.reads.count).toBe(atStart);
        pointer("pointerup", m.root, 8);
    });
});

describe("keyboard drag and drop (D8)", () => {
    it("grabs with Space, moves through every place with the arrows, drops with Enter", () => {
        const m = setup();
        const handle = () => m.part("handle", "r1");
        handle().focus();
        expect(key(handle(), " ").defaultPrevented).toBe(true);
        expect(m.engine.get("drag")).toMatchObject({
            nodeId: "r1",
            keyboard: true,
            to: { groupId: "root", index: 0 },
        });
        key(handle(), "ArrowDown");
        expect(m.engine.get("drag")?.to).toEqual({ groupId: "root", index: 1 });
        key(handle(), "ArrowDown");
        expect(m.engine.get("drag")?.to).toEqual({ groupId: "g1", index: 0 });
        key(handle(), "ArrowDown");
        expect(m.engine.get("drag")?.to).toEqual({ groupId: "g1", index: 1 });
        key(handle(), "ArrowDown");
        expect(m.engine.get("drag")?.to).toEqual({ groupId: "root", index: 2 });
        key(handle(), "ArrowDown");
        expect(m.engine.get("drag")?.to).toEqual({ groupId: "root", index: 2 });
        key(handle(), "ArrowUp");
        expect(key(handle(), "Enter").defaultPrevented).toBe(true);
        expect(m.model.get("group-children-ids-by", { groupId: "g1" })).toEqual(
            ["r3", "r1"],
        );
        expect(m.focused()).toBe("r1");
        expect(m.heard.map(({ kind }) => kind)).toEqual([
            "grab",
            "drag-over",
            "drag-over",
            "drag-over",
            "drag-over",
            "drag-over",
            "drag-over",
            "node.move",
            "drop",
        ]);
    });

    it("cancels with Escape (and Tab), and skips the places it may not take", () => {
        const model = modelOf();
        model.run("node.set-disabled", { nodeId: "g1", disabled: true });
        const m = setup(model);
        const handle = () => m.part("handle", "r1");
        handle().focus();
        key(handle(), " ");
        key(handle(), "ArrowDown");
        key(handle(), "ArrowDown");
        expect(m.engine.get("drag")?.to).toEqual({ groupId: "root", index: 2 });
        expect(key(handle(), "Escape").defaultPrevented).toBe(true);
        expect(m.engine.get("drag")).toBeNull();
        expect(
            m.model.get("group-children-ids-by", { groupId: "root" }),
        ).toEqual(["r1", "r2", "g1"]);
        key(handle(), " ");
        expect(key(handle(), "Tab").defaultPrevented).toBe(false);
        expect(m.engine.get("drag")).toBeNull();
    });

    it("runs as engine actions too: grab, drop and cancel-drag", () => {
        const m = setup();
        expect(m.engine.can("drop")).toBe(false);
        expect(m.engine.run("grab", { nodeId: "root" })).toMatchObject({
            ok: false,
        });
        expect(m.engine.run("grab", { nodeId: "r2" })).toEqual({
            ok: true,
            value: { id: "r2" },
        });
        expect(m.engine.run("grab", { nodeId: "r1" })).toMatchObject({
            ok: false,
        });
        expect(m.engine.run("cancel-drag")).toEqual({
            ok: true,
            value: { id: "r2" },
        });
        expect(m.engine.get("drag")).toBeNull();
    });
});
