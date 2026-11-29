// The structure's keyboard through the engine (D8): one tab stop over the handles, the arrows,
// Home and End, and the focus after an add and a removal.
import { fireEvent } from "@testing-library/dom";
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { AppRule, modelOf, mountApp, part, view } from "./query-builder";
import { flush } from "./render-counter";

const focused = () => document.activeElement?.getAttribute("data-node-id");

describe("the structure's keyboard", () => {
    it("has one tab stop, the root's handle at first, then the node last focused", async () => {
        mountApp({ model: modelOf() });
        await flush();
        const stops = document.querySelectorAll(
            '[data-query-builder-part="handle"][tabindex="0"]',
        );
        expect(stops).toHaveLength(1);
        expect(stops[0]?.getAttribute("data-node-id")).toBe("root");
        part("handle", "r2").focus();
        await flush();
        expect(part("handle", "r2").getAttribute("tabindex")).toBe("0");
        expect(part("handle", "root").getAttribute("tabindex")).toBe("-1");
    });

    it("moves through the nodes in document order", async () => {
        mountApp({ model: modelOf() });
        await flush();
        part("handle", "root").focus();
        const press = async (key: string) => {
            fireEvent.keyDown(document.activeElement as Element, { key });
            await flush();
        };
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
        mountApp({ model });
        await flush();
        part("handle", "r1").focus();
        model.run("rule.add", { groupId: "root", index: 1 });
        await flush();
        expect(focused()).toBe("new1");
        model.run("node.remove", { nodeId: "new1" });
        await flush();
        expect(focused()).toBe("r2");
    });

    it("keeps the focus in a value input while typing a long value", async () => {
        const model = modelOf();
        mountApp({ model });
        await flush();
        const input = part("value", "r1") as HTMLInputElement;
        input.focus();
        let typed = "";
        for (const letter of "a long value typed letter by letter") {
            typed += letter;
            const active = document.activeElement as HTMLInputElement;
            active.value = typed;
            fireEvent.input(active);
            await flush();
        }
        expect(document.activeElement).toBe(input);
        expect(model.get("node-by", { id: "r1" })).toMatchObject({
            value: typed,
        });
    });
});

/** A query builder whose children the app may hide (a collapsed group), and a button outside it. */
const Collapsible = view(
    "Collapsible",
    `<QueryBuilder.Root :model="model">
        <QueryBuilder.Group>
            <QueryBuilder.Rules v-if="open" v-slot="{ child }">
                <AppRule v-if="child.type === 'rule'" :node-id="child.id" />
            </QueryBuilder.Rules>
        </QueryBuilder.Group>
    </QueryBuilder.Root>
    <button type="button">Outside</button>`,
    { props: ["model", "open"], components: { AppRule } },
);

describe("the focus of a handle that unmounts", () => {
    it("is not taken back by a later mount of the same node", async () => {
        const model = modelOf();
        const wrapper = mount(Collapsible, {
            props: { model, open: true },
            attachTo: document.body,
        });
        await flush();
        part("handle", "r1").focus();
        await wrapper.setProps({ open: false });
        const outside = document.querySelector(
            "button:not([data-query-builder-part])",
        ) as HTMLButtonElement;
        outside.focus();
        await flush();
        await wrapper.setProps({ open: true });
        await flush();
        expect(document.activeElement).toBe(outside);
    });
});
