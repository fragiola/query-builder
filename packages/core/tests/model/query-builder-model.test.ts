import { describe, expect, it, vi } from "vitest";
import { type CommandEvent, veto } from "../../src/index";
import { modelOf } from "../fixture";

describe("the model's surface", () => {
    it("is exactly the five verbs, use, subscribe and dispatch, bound and frozen", () => {
        const model = modelOf();
        expect(Object.keys(model).sort()).toEqual([
            "can",
            "check",
            "dispatch",
            "get",
            "is",
            "run",
            "subscribe",
            "use",
        ]);
        expect(Object.isFrozen(model)).toBe(true);
        const { run, get } = model;
        expect(run("group.set-not", { groupId: "g1", not: true }).ok).toBe(
            true,
        );
        expect(get("node-by", { id: "g1" })).toMatchObject({ not: true });
    });
});

describe("commands never throw", () => {
    it("answers an unknown command, a malformed payload or garbage with a result", () => {
        const model = modelOf();
        expect(model.run("rule.explode" as never, {} as never)).toEqual({
            ok: false,
            error: { code: "not_found", message: 'no command "rule.explode"' },
        });
        expect(model.run("rule.set-value", { ruleId: 3 } as never)).toEqual({
            ok: false,
            error: {
                code: "invalid_payload",
                message: "/value is required",
                path: "/value",
                issues: [
                    { path: "/value", message: "is required" },
                    { path: "/ruleId", message: "must be a string" },
                ],
            },
        });
        for (const garbage of [
            null,
            undefined,
            1,
            "x",
            [],
            { ruleId: "r1", value: 1, extra: true },
        ]) {
            const result = model.run("rule.set-value", garbage as never);
            expect(result.ok).toBe(false);
            expect(!result.ok && result.error.code).toBe("invalid_payload");
        }
        expect(
            model.run("node.move", {
                nodeId: "r1",
                to: { groupId: "g1", index: -1 },
            }),
        ).toMatchObject({
            error: {
                code: "invalid_payload",
                path: "/to/index",
                message: "/to/index must be 0 or more",
            },
        });
    });

    it("can and check ask the same rules as run, and leave nothing behind", () => {
        const model = modelOf();
        const before = model.get("query");
        expect(model.check("node.remove", { nodeId: "g1" })).toEqual({
            ok: true,
            value: { id: "g1" },
        });
        expect(model.can("node.remove", { nodeId: "g1" })).toBe(true);
        expect(model.can("node.remove", { nodeId: "root" })).toBe(false);
        expect(model.get("query")).toBe(before);
        expect(model.get("node-by", { id: "r3" })).toBeDefined();
    });
});

describe("batch", () => {
    it("runs every command as one step, with one event", () => {
        const model = modelOf();
        const events: CommandEvent[] = [];
        model.subscribe((event) => events.push(event));
        const result = model.run("batch", {
            commands: [
                { command: "rule.add", payload: { groupId: "g1", id: "a" } },
                {
                    command: "rule.set-field",
                    payload: { ruleId: "a", field: "age" },
                },
            ],
        });
        expect(result).toEqual({
            ok: true,
            value: { results: [{ id: "a" }, { id: "a" }] },
        });
        expect(events).toHaveLength(1);
        expect(events[0]?.command).toBe("batch");
        expect(events[0]?.commands).toHaveLength(2);
    });

    it("is all or nothing: a later failure undoes the earlier commands", () => {
        const model = modelOf();
        const before = model.get("query");
        const listener = vi.fn();
        model.subscribe(listener);
        const result = model.run("batch", {
            commands: [
                { command: "node.remove", payload: { nodeId: "r1" } },
                { command: "rule.add", payload: { groupId: "g1", id: "a" } },
                {
                    command: "rule.set-value",
                    payload: { ruleId: "nope", value: 1 },
                },
            ],
        });
        expect(result).toEqual({
            ok: false,
            error: { code: "not_found", message: 'no rule "nope"' },
        });
        expect(model.get("query")).toBe(before);
        expect(model.get("node-by", { id: "r1" })).toBeDefined();
        expect(model.get("node-by", { id: "a" })).toBeUndefined();
        expect(model.get("node-parent-by", { nodeId: "r1" })?.id).toBe("root");
        expect(listener).not.toHaveBeenCalled();
        expect(
            model.run("batch", { commands: [{ command: "x.y", payload: {} }] }),
        ).toMatchObject({
            error: { code: "not_found", path: "/commands/0" },
        });
        expect(
            model.run("batch", {
                commands: [{ command: "rule.add", payload: {} }],
            }),
        ).toMatchObject({
            error: { code: "invalid_payload", path: "/commands/0/groupId" },
        });
    });
});

describe("middleware", () => {
    it("runs outermost first, can veto, and sees the payload narrowed by the command", () => {
        const model = modelOf();
        const order: string[] = [];
        model.use((ctx, next) => {
            order.push("outer");
            if (ctx.command === "node.remove" && ctx.payload.nodeId === "g1")
                return veto("Keep it.");
            return next();
        });
        model.use((_ctx, next) => {
            order.push("inner");
            return next();
        });
        expect(model.run("node.remove", { nodeId: "g1" })).toEqual({
            ok: false,
            error: { code: "vetoed", message: "Keep it." },
        });
        expect(order).toEqual(["outer"]);
        expect(model.run("node.remove", { nodeId: "r1" }).ok).toBe(true);
        expect(order).toEqual(["outer", "outer", "inner"]);
    });

    it("may rewrite the payload, which is validated again", () => {
        const model = modelOf();
        const remove = model.use((ctx, next) => {
            if (ctx.command === "rule.add")
                ctx.payload = { ...ctx.payload, field: "age" };
            return next();
        });
        model.run("rule.add", { groupId: "root", id: "x" });
        expect(model.get("node-by", { id: "x" })).toMatchObject({
            field: "age",
        });
        remove();
        model.use((ctx, next) => {
            if (ctx.command === "rule.add")
                ctx.payload = { ...ctx.payload, index: -2 };
            return next();
        });
        expect(model.run("rule.add", { groupId: "root" })).toMatchObject({
            error: { code: "invalid_payload" },
        });
    });

    it("sees the committed state, reads as the command does, and knows dry runs, meta and transient steps", () => {
        const model = modelOf();
        const seen: unknown[] = [];
        model.use((ctx, next) => {
            seen.push([
                ctx.command,
                ctx.dryRun,
                ctx.transient,
                ctx.meta,
                ctx.state.rules.length,
                ctx.get("query").rules.length,
            ]);
            return next();
        });
        model.can("node.remove", { nodeId: "r1" });
        model.run(
            "node.remove",
            { nodeId: "r1" },
            { transient: true, meta: { by: "drag" } },
        );
        model.run("batch", {
            commands: [
                { command: "node.remove", payload: { nodeId: "r2" } },
                { command: "node.remove", payload: { nodeId: "g1" } },
            ],
        });
        expect(seen).toEqual([
            ["node.remove", true, false, undefined, 3, 3],
            ["node.remove", false, true, { by: "drag" }, 3, 3],
            ["batch", false, false, undefined, 2, 2],
            ["node.remove", false, false, undefined, 2, 2],
            ["node.remove", false, false, undefined, 2, 1],
        ]);
    });

    it("turns a throwing middleware into a middleware_error and keeps the state", () => {
        const model = modelOf();
        model.use(() => {
            throw new Error("boom");
        });
        expect(model.run("node.remove", { nodeId: "r1" })).toEqual({
            ok: false,
            error: { code: "middleware_error", message: "Error: boom" },
        });
        expect(model.get("node-by", { id: "r1" })).toBeDefined();
    });
});

describe("events", () => {
    it("tells each commit once with its before and after, and nothing for a no-op or a failure", () => {
        const model = modelOf();
        const events: CommandEvent[] = [];
        const stop = model.subscribe((event) => events.push(event));
        const before = model.get("query");
        model.run("group.set-not", { groupId: "g1", not: true }, { meta: 1 });
        model.run("node.remove", { nodeId: "root" });
        model.can("node.remove", { nodeId: "r1" });
        expect(events).toHaveLength(1);
        expect(events[0]).toMatchObject({
            command: "group.set-not",
            payload: { groupId: "g1", not: true },
            result: { id: "g1" },
            before,
            after: model.get("query"),
            transient: false,
            meta: 1,
        });
        stop();
        model.run("group.set-not", { groupId: "g1", not: false });
        expect(events).toHaveLength(1);
    });

    it("lets a listener run a command after the commit, and refuses one during a command", () => {
        const model = modelOf();
        model.subscribe((event) => {
            if (event.command === "rule.add")
                model.run("rule.set-value", {
                    ruleId: "x",
                    value: "set by a listener",
                });
        });
        model.run("rule.add", { groupId: "root", id: "x" });
        expect(model.get("node-by", { id: "x" })).toMatchObject({
            value: "set by a listener",
        });
        let inner: unknown;
        model.use((ctx, next) => {
            if (ctx.command === "node.remove")
                inner = model.run("node.remove", { nodeId: "r2" });
            return next();
        });
        model.run("node.remove", { nodeId: "r1" });
        expect(inner).toEqual({
            ok: false,
            error: { code: "refused", message: "a command is already running" },
        });
    });
});

describe("dispatch: untrusted JSON", () => {
    it("validates the envelope and the payload, then runs the command", () => {
        const model = modelOf();
        expect(
            model.dispatch({
                command: "group.set-not",
                payload: { groupId: "g1", not: true },
            }),
        ).toEqual({
            ok: true,
            value: { id: "g1" },
        });
        expect(model.dispatch("rm -rf /")).toMatchObject({
            ok: false,
            error: { code: "invalid_payload" },
        });
        expect(model.dispatch({ payload: {} })).toMatchObject({
            error: { code: "invalid_payload", path: "/command" },
        });
        expect(
            model.dispatch({ command: "node.remove", payload: { nodeId: 1 } }),
        ).toMatchObject({
            error: { code: "invalid_payload", path: "/nodeId" },
        });
        expect(
            model.dispatch({ command: "node.remove", extra: 1 }),
        ).toMatchObject({ error: { path: "/extra" } });
    });
});
