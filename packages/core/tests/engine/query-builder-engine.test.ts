// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { type Announcement, createQueryBuilderEngine } from "../../src/index";
import { modelOf } from "../fixture";
import { key, type Mounted, mount } from "./harness";

let mounted: Mounted | undefined;
afterEach(() => {
    mounted?.unmount();
    mounted = undefined;
});
const use = (...args: Parameters<typeof mount>) => {
    mounted = mount(...args);
    return mounted;
};

describe("the engine's surface", () => {
    it("is exactly the five verbs, subscribe and adapter", () => {
        const engine = createQueryBuilderEngine(modelOf());
        expect(Object.keys(engine).sort()).toEqual([
            "adapter",
            "can",
            "check",
            "get",
            "is",
            "run",
            "subscribe",
        ]);
        expect(Object.keys(engine.adapter).sort()).toEqual([
            "attach",
            "flush",
            "model",
            "subscribe",
        ]);
        expect(Object.isFrozen(engine)).toBe(true);
    });

    it("refuses an uninstalled feature's action with the feature named, and an unknown one", () => {
        const engine = createQueryBuilderEngine(modelOf()) as unknown as {
            run(key: string, payload?: unknown): unknown;
            get(key: string): unknown;
        };
        expect(engine.run("grab", { nodeId: "r1" })).toEqual({
            ok: false,
            error: {
                code: "not_found",
                message: '"grab" requires the dragAndDrop() feature',
            },
        });
        expect(engine.run("fly")).toEqual({
            ok: false,
            error: { code: "not_found", message: 'no command "fly"' },
        });
        expect(engine.get("drag")).toBeUndefined();
    });
});

describe("structure navigation (D8): a roving focus over the handles", () => {
    it("makes one handle the tab stop, the root's until another is focused", () => {
        const { part, engine } = use();
        expect(part("handle", "root").getAttribute("tabindex")).toBe("0");
        expect(part("handle", "r1").getAttribute("tabindex")).toBe("-1");
        part("handle", "r2").focus();
        expect(engine.get("active-node-id")).toBe("r2");

        expect(part("handle", "r2").getAttribute("tabindex")).toBe("0");
        expect(part("handle", "root").getAttribute("tabindex")).toBe("-1");
    });

    it("moves with Up and Down in document order, Home and End, Left to the parent, Right into a group", () => {
        const { part, focused } = use();
        part("handle", "root").focus();
        const press = (name: string) =>
            key(document.activeElement as Element, name);
        expect(press("ArrowDown").defaultPrevented).toBe(true);
        expect(focused()).toBe("r1");
        press("ArrowDown");
        press("ArrowDown");
        expect(focused()).toBe("g1");
        press("ArrowDown");
        expect(focused()).toBe("r3");
        press("ArrowDown");
        expect(focused()).toBe("r3");
        press("ArrowLeft");
        expect(focused()).toBe("g1");
        press("ArrowRight");
        expect(focused()).toBe("r3");
        press("Home");
        expect(focused()).toBe("root");
        press("End");
        expect(focused()).toBe("r3");
        press("ArrowUp");
        expect(focused()).toBe("g1");
        press("ArrowRight");
        press("ArrowLeft");
        press("ArrowLeft");
        expect(focused()).toBe("root");
        expect(press("ArrowLeft").defaultPrevented).toBe(false);
        part("handle", "r1").focus();
        expect(press("ArrowRight").defaultPrevented).toBe(false);
        expect(press("a").defaultPrevented).toBe(false);
    });

    it("leaves keys on the app's own controls alone", () => {
        const { part, focused } = use();
        const input = document.createElement("input");
        part("rule", "r1").append(input);
        input.focus();
        expect(key(input, "ArrowDown").defaultPrevented).toBe(false);
        expect(focused()).toBeNull();
    });

    it("focuses a node on demand; a missing one leaves the tab stop where it was", () => {
        const { engine, focused, part } = use();
        expect(engine.can("focus", { nodeId: "r3" })).toBe(true);
        expect(focused()).toBeNull();
        expect(engine.run("focus", { nodeId: "r3" })).toEqual({
            ok: true,
            value: { id: "r3" },
        });
        expect(focused()).toBe("r3");
        engine.run("focus", { nodeId: "x" });
        expect(focused()).toBe("r3");
        expect(part("handle", "r3").getAttribute("tabindex")).toBe("0");
    });

    it("gives the tab stop back to the root when its node goes away out of view", () => {
        const { model, part, engine } = use();
        part("handle", "r3").focus();
        const outside = document.createElement("button");
        document.body.append(outside);
        outside.focus();
        model.run("batch", {
            commands: [{ command: "node.remove", payload: { nodeId: "r3" } }],
        });
        expect(engine.get("active-node-id")).toBe("root");
        expect(part("handle", "root").getAttribute("tabindex")).toBe("0");
        expect(document.activeElement).toBe(outside);
        outside.remove();
    });
});

describe("focus after edits (D8)", () => {
    it("goes to a new node's handle after rule.add and group.add, once rendered", () => {
        const { model, part, focused } = use();
        part("handle", "r1").focus();
        model.run("rule.add", { groupId: "g1", id: "new" });
        expect(focused()).toBe("new");
        model.run("group.add", { groupId: "root", id: "ng" });
        expect(focused()).toBe("ng");
    });

    it("does not take the focus from outside the query builder", () => {
        const { model, focused } = use();
        const outside = document.createElement("button");
        document.body.append(outside);
        outside.focus();
        model.run("rule.add", { groupId: "root", id: "new" });
        expect(document.activeElement).toBe(outside);
        expect(focused()).toBeNull();
        outside.remove();
    });

    it("moves the focus out of a removed rule whose own control held it, never from outside", () => {
        const { model, part, focused } = use();
        part("handle", "r1").focus();
        const button = document.createElement("button");
        part("rule", "r2").append(button);
        button.focus();
        model.run("node.remove", { nodeId: "r2" });
        expect(focused()).toBe("g1");
        const outside = document.createElement("input");
        document.body.append(outside);
        part("handle", "g1").focus();
        outside.focus();
        model.run("node.remove", { nodeId: "g1" });
        expect(document.activeElement).toBe(outside);
        outside.remove();
    });

    it("goes after node.remove to the next sibling, else the previous, else the parent", () => {
        const { model, part, focused } = use();
        part("handle", "r3").focus();
        model.run("node.remove", { nodeId: "r3" });
        expect(focused()).toBe("g1");
        part("handle", "r1").focus();
        model.run("node.remove", { nodeId: "r1" });
        expect(focused()).toBe("r2");
        model.run("node.remove", { nodeId: "g1" });
        expect(focused()).toBe("r2");
        model.run("rule.add", { groupId: "root", id: "last" });
        expect(focused()).toBe("last");
        model.run("node.remove", { nodeId: "last" });
        expect(focused()).toBe("r2");
    });
});

describe("flush, which every mounted handle calls", () => {
    it("looks no handle up while no node waits for the focus", () => {
        const { model, engine, root, part, focused, render } = use(
            modelOf(),
            [],
            false,
        );
        const lookups = vi.spyOn(root, "querySelectorAll");
        for (let i = 0; i < 300; i++) engine.adapter.flush();
        expect(lookups).toHaveBeenCalledTimes(0);
        // a node waiting for its handle: looked up on every flush until it is rendered
        part("handle", "r1").focus();
        model.run("rule.add", { groupId: "root", id: "new" });
        const waiting = lookups.mock.calls.length;
        engine.adapter.flush();
        expect(lookups).toHaveBeenCalledTimes(waiting + 1);
        expect(focused()).toBe("r1");
        render();
        expect(focused()).toBe("new");
        const after = lookups.mock.calls.length;
        for (let i = 0; i < 300; i++) engine.adapter.flush();
        expect(lookups).toHaveBeenCalledTimes(after);
    });
});

describe("announcements as data (D8)", () => {
    it("tells each structural commit, never with text", () => {
        const { model, engine } = use();
        const heard: Announcement[] = [];
        const stop = engine.subscribe((announcement) =>
            heard.push(announcement),
        );
        model.run("rule.add", { groupId: "root", id: "a" });
        model.run("rule.set-value", { ruleId: "a", value: "x" });
        model.run("node.move", {
            nodeId: "a",
            to: { groupId: "g1", index: 0 },
        });
        model.run("node.clone", { nodeId: "a" });
        model.run("node.remove", { nodeId: "a" });
        expect(heard).toEqual([
            { kind: "rule.add", nodeId: "a" },
            { kind: "node.move", nodeId: "a" },
            { kind: "node.clone", nodeId: "id1" },
            { kind: "node.remove", nodeId: "a" },
        ]);
        stop();
        model.run("group.add", { groupId: "root" });
        expect(heard).toHaveLength(4);
    });
});

describe("attach and detach", () => {
    it("hears the model only while attached", () => {
        const model = modelOf();
        const engine = createQueryBuilderEngine(model);
        const heard: Announcement[] = [];
        engine.subscribe((announcement) => heard.push(announcement));
        const root = document.createElement("div");
        const detach = engine.adapter.attach(root);
        model.run("rule.add", { groupId: "root", id: "a" });
        detach();
        model.run("rule.add", { groupId: "root", id: "b" });
        expect(heard).toEqual([{ kind: "rule.add", nodeId: "a" }]);
    });

    it("listens only while attached", () => {
        const model = modelOf();
        const engine = createQueryBuilderEngine(model);
        const root = document.createElement("div");
        const handle = document.createElement("button");
        handle.setAttribute("data-query-builder-part", "handle");
        handle.setAttribute("data-node-id", "r1");
        root.append(handle);
        document.body.append(root);
        const view = vi.fn();
        engine.adapter.subscribe(view);
        const detach = engine.adapter.attach(root);
        handle.focus();
        expect(engine.get("active-node-id")).toBe("r1");
        expect(view).toHaveBeenCalledTimes(1);
        detach();
        expect(key(handle, "ArrowDown").defaultPrevented).toBe(false);
        root.remove();
    });
});
