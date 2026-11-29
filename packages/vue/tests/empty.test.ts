// `QueryBuilder.Empty` in Vue (Epic #26, Issue #25), packages/react's tests: a group's empty state,
// rendered only while the group has no children, beside the list, with its part attributes, a
// nested group's by `nodeId`, `as` and the `#render` slot, the focus after adding from it, and
// render counts.
import { fireEvent } from "@testing-library/dom";
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { flat, modelOf, mountApp, part, view } from "./query-builder";
import { COUNTER, countRenders, flush } from "./render-counter";

const empties = () =>
    document.querySelectorAll('[data-query-builder-part="empty"]');

describe("QueryBuilder.Empty", () => {
    it("renders its slot only while its group is empty", async () => {
        const model = modelOf(flat(1));
        mountApp({ model });
        await flush();
        expect(empties()).toHaveLength(0);
        model.run("node.remove", { nodeId: "r0" });
        await flush();
        expect(part("empty", "root").textContent).toBe("No rules. Add rule");
        model.run("rule.add", { groupId: "root" });
        await flush();
        expect(empties()).toHaveLength(0);
    });

    it("carries its part attributes, and sits beside the list, never in it", async () => {
        const model = modelOf(flat(0));
        model.run("node.set-disabled", { nodeId: "root", disabled: true });
        mountApp({ model });
        await flush();
        const empty = part("empty", "root");
        expect(empty.getAttribute("data-query-builder-path")).toBe("/");
        expect(empty.hasAttribute("data-disabled")).toBe(true);
        expect(empty.hasAttribute("role")).toBe(false);
        expect(empty.closest('[role="list"]')).toBeNull();
        expect(empty.parentElement).toBe(part("group", "root"));
    });

    it("targets a nested group by nodeId, or the enclosing group", async () => {
        const model = modelOf();
        mount(
            view(
                "Nested",
                `<QueryBuilder.Root :model="model">
                    <QueryBuilder.Group>
                        <QueryBuilder.Empty node-id="g1">g1 is empty</QueryBuilder.Empty>
                        <QueryBuilder.Empty>the root is empty</QueryBuilder.Empty>
                    </QueryBuilder.Group>
                </QueryBuilder.Root>`,
                { props: ["model"] },
            ),
            { props: { model }, attachTo: document.body },
        );
        await flush();
        expect(empties()).toHaveLength(0);
        model.run("node.remove", { nodeId: "r3" });
        await flush();
        expect(part("empty", "g1").textContent).toBe("g1 is empty");
        expect(empties()).toHaveLength(1);
    });

    it("renders `as` a tag, and the `#render` slot with the props and the state", async () => {
        const model = modelOf(flat(0));
        mount(
            view(
                "Rendered",
                `<QueryBuilder.Root :model="model">
                    <QueryBuilder.Empty as="section" class="empty">Nothing yet</QueryBuilder.Empty>
                    <QueryBuilder.Empty>
                        <template #render="{ props, state, children }">
                            <aside v-bind="props" :data-group="state.nodeId"><component :is="children" /></aside>
                        </template>
                        Nothing here
                    </QueryBuilder.Empty>
                </QueryBuilder.Root>`,
                { props: ["model"] },
            ),
            { props: { model }, attachTo: document.body },
        );
        await flush();
        const [section, aside] = [...empties()] as HTMLElement[];
        expect(section?.tagName).toBe("SECTION");
        expect(section?.className).toBe("empty");
        expect(section?.textContent).toBe("Nothing yet");
        expect(aside?.tagName).toBe("ASIDE");
        expect(aside?.getAttribute("data-group")).toBe("root");
        expect(aside?.textContent?.trim()).toBe("Nothing here");
    });

    it("hands the focus to the new rule's handle after adding from it", async () => {
        mountApp({ model: modelOf(flat(0)) });
        await flush();
        const add = part("empty", "root").querySelector("button");
        add?.focus();
        fireEvent.click(add as HTMLButtonElement);
        await flush();
        await flush();
        expect(empties()).toHaveLength(0);
        const handle = document.activeElement;
        expect(handle?.getAttribute("data-query-builder-part")).toBe("handle");
        expect(handle?.getAttribute("data-node-id")).toBe("new1");
    });
});

describe("QueryBuilder.Empty render counts", () => {
    const mixins = [COUNTER];

    it("renders 0 times for a second rule, a removal of one of two and an edit", async () => {
        const model = modelOf(flat(1));
        mountApp({ model }, { mixins });
        await flush();
        for (const step of [
            () => model.run("rule.add", { groupId: "root" }),
            () => model.run("rule.set-value", { ruleId: "r0", value: "x" }),
            () => model.run("node.remove", { nodeId: "r0" }),
        ]) {
            const count = await countRenders(() => void step());
            expect(count.byName.QueryBuilderEmpty).toBeUndefined();
            expect(count.byName.AppEmpty).toBeUndefined();
        }
    });

    it("renders once for the empty to non-empty transition, and back", async () => {
        const model = modelOf(flat(0));
        mountApp({ model }, { mixins });
        await flush();
        const added = await countRenders(
            () => void model.run("rule.add", { groupId: "root" }),
        );
        expect(added.byName.QueryBuilderEmpty).toBe(1);
        const removed = await countRenders(
            () => void model.run("node.remove", { nodeId: "new1" }),
        );
        expect(removed.byName.QueryBuilderEmpty).toBe(1);
        expect(removed.byName.AppEmpty).toBe(1);
    });
});
