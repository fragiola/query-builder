// The structure's keyboard through the engine (D8): one tab stop over the handles, the arrows,
// Home and End, and the focus after an add and a removal; and the zoneless render: a key press
// shows its result before the next task.
import {
    ChangeDetectionStrategy,
    Component,
    input,
    signal,
} from "@angular/core";
import { fireEvent } from "@testing-library/dom";
import { describe, expect, it } from "vitest";
import type { QueryBuilderModel } from "../src/public-api";
import { QUERY_BUILDER } from "../src/public-api";
import {
    AppRule,
    flat,
    microtasks,
    modelOf,
    mountApp,
    part,
    settle,
} from "./query-builder";

const focused = () => document.activeElement?.getAttribute("data-node-id");

const press = async (key: string) => {
    fireEvent.keyDown(document.activeElement as Element, { key });
    await settle();
};

describe("the structure's keyboard", () => {
    it("has one tab stop, the root's handle at first, then the node last focused", async () => {
        await mountApp({ model: modelOf() });
        const stops = document.querySelectorAll(
            '[data-query-builder-part="handle"][tabindex="0"]',
        );
        expect(stops).toHaveLength(1);
        expect(stops[0]?.getAttribute("data-node-id")).toBe("root");
        part("handle", "r2").focus();
        await settle();
        expect(part("handle", "r2").getAttribute("tabindex")).toBe("0");
        expect(part("handle", "root").getAttribute("tabindex")).toBe("-1");
    });

    it("moves through the nodes in document order", async () => {
        await mountApp({ model: modelOf() });
        part("handle", "root").focus();
        await press("ArrowDown");
        expect(focused()).toBe("r1");
        await press("End");
        expect(focused()).toBe("r3");
        await press("ArrowLeft");
        expect(focused()).toBe("g1");
        await press("ArrowRight");
        expect(focused()).toBe("r3");
        await press("Home");
        expect(focused()).toBe("root");
        await press("ArrowUp");
        expect(focused()).toBe("root");
    });

    it("focuses a new node's handle after an add, and the next sibling after a removal", async () => {
        const model = modelOf();
        await mountApp({ model });
        part("handle", "r1").focus();
        model.run("rule.add", { groupId: "root", index: 1 });
        await settle();
        expect(focused()).toBe("new1");
        model.run("node.remove", { nodeId: "new1" });
        await settle();
        expect(focused()).toBe("r2");
    });

    it("keeps the focus in a value input while typing a long value", async () => {
        const model = modelOf();
        await mountApp({ model });
        const input = part("value", "r1") as HTMLInputElement;
        input.focus();
        let typed = "";
        for (const letter of "a long value typed letter by letter") {
            typed += letter;
            const active = document.activeElement as HTMLInputElement;
            active.value = typed;
            fireEvent.input(active);
            await settle();
        }
        expect(document.activeElement).toBe(input);
        expect(model.get("node-by", { id: "r1" })).toMatchObject({
            value: typed,
        });
    });
});

describe("the zoneless render", () => {
    it("shows a key press's result before the next task: one render per root and task", async () => {
        await mountApp({ model: modelOf(flat(3)) });
        part("handle", "r0").focus();
        await settle();
        fireEvent.keyDown(part("handle", "r0"), { key: "ArrowDown" });
        // no timer, no frame: the microtask the root queued
        await microtasks();
        expect(focused()).toBe("r1");
        expect(part("handle", "r1").getAttribute("tabindex")).toBe("0");
        expect(part("handle", "r0").getAttribute("tabindex")).toBe("-1");
    });

    it("shows a command's result before the next task", async () => {
        const model = modelOf();
        await mountApp({ model });
        model.run("group.set-not", { groupId: "g1", not: true });
        await microtasks();
        expect(part("group", "g1").hasAttribute("data-not")).toBe(true);
        expect(part("not", "g1").getAttribute("aria-pressed")).toBe("true");
    });
});

@Component({
    selector: "collapsible-app",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER, AppRule],
    template: `<div [queryBuilderRoot]="model()">
            <div queryBuilderGroup>
                @if (open()) {
                    <div queryBuilderRules>
                        <div *queryBuilderChild="let child" [queryBuilderItem]="child">
                            @if (child.type === "rule") { <app-rule [nodeId]="child.id" /> }
                        </div>
                    </div>
                }
            </div>
        </div>
        <button type="button">Outside</button>`,
})
class Collapsible {
    readonly model = input.required<QueryBuilderModel>();
    readonly open = signal(true);
}

describe("the focus of a handle that goes away", () => {
    it("is not taken back by a later render of the same node", async () => {
        const fixture = await mountApp({ model: modelOf() }, Collapsible);
        part("handle", "r1").focus();
        fixture.componentInstance.open.set(false);
        await settle();
        const outside = document.querySelector(
            "button:not([data-query-builder-part])",
        ) as HTMLButtonElement;
        outside.focus();
        fixture.componentInstance.open.set(true);
        await settle();
        expect(document.activeElement).toBe(outside);
    });
});
