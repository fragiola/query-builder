// The primitive contract in Vue (../guidelines/components/primitives.md#in-vue-and-angular): `as`
// (a tag or a component) and the `#render` scoped slot with `{ props, state, children }`,
// fallthrough attributes and composed listeners, plain `class`/`style` merged, a template ref is
// the part's component (`$el` its element), boolean `data-*` present or absent, and no text or
// accessible name of its own.
import { fireEvent } from "@testing-library/dom";
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { defineComponent, h, ref } from "vue";
import { QueryBuilder } from "../src/index";
import { AppRule, modelOf, mountApp, part, view } from "./query-builder";
import { flush } from "./render-counter";

describe("the primitive contract", () => {
    it("renders `as` a tag or a component, and the `#render` slot with the props and the state", async () => {
        const model = modelOf();
        const Section = defineComponent({
            name: "AppSection",
            setup:
                (_, { slots }) =>
                () =>
                    h("section", slots.default?.()),
        });
        mount(
            view(
                "Contract",
                `<QueryBuilder.Root :model="model" as="section">
                    <QueryBuilder.Group>
                        <template #render="{ props, state, children }">
                            <fieldset v-bind="props" :data-combinator="state.combinator">
                                <component :is="children" />
                            </fieldset>
                        </template>
                        <QueryBuilder.Rules :as="Section" v-slot="{ child }">
                            <AppRule v-if="child.type === 'rule'" :node-id="child.id" />
                        </QueryBuilder.Rules>
                    </QueryBuilder.Group>
                </QueryBuilder.Root>`,
                {
                    props: ["model"],
                    components: { AppRule },
                    setup: () => ({ Section }),
                },
            ),
            { props: { model }, attachTo: document.body },
        );
        await flush();
        expect(part("root").tagName).toBe("SECTION");
        const group = part("group", "root");
        expect(group.tagName).toBe("FIELDSET");
        expect(group.getAttribute("data-combinator")).toBe("and");
        expect(group.getAttribute("role")).toBe("group");
        // the component's root element carries the part's attributes, the children inside it
        expect(part("rules", "root").tagName).toBe("SECTION");
        expect(part("rule", "r1").closest("fieldset")).toBe(group);
    });

    it("forwards attributes, composes listeners (internal first) and merges class and style", async () => {
        const model = modelOf();
        const order: string[] = [];
        let commands = 0;
        model.use((_, next) => {
            commands++;
            return next();
        });
        mount(
            view(
                "Contract",
                `<QueryBuilder.Root :model="model">
                    <QueryBuilder.Group id="the-group" data-extra="1">
                        <QueryBuilder.Combinator v-slot="{ combinator }" class="combinator" :class="'c-' + model.get('query').combinator"
                            style="opacity: 0.5" @click="clicked">{{ combinator }}</QueryBuilder.Combinator>
                    </QueryBuilder.Group>
                </QueryBuilder.Root>`,
                {
                    props: ["model"],
                    setup: () => ({
                        clicked: () => order.push(`app:${commands}`),
                    }),
                },
            ),
            { props: { model }, attachTo: document.body },
        );
        await flush();
        const group = part("group", "root");
        expect(group.id).toBe("the-group");
        expect(group.getAttribute("data-extra")).toBe("1");
        const combinator = part("combinator", "root");
        expect(combinator.className).toBe("combinator c-and");
        expect(combinator.style.opacity).toBe("0.5");
        expect(combinator.textContent).toBe("and");
        fireEvent.click(combinator);
        await flush();
        // the command ran before the app's listener
        expect(order).toEqual(["app:1"]);
        expect(combinator.textContent).toBe("or");
    });

    it("gives a template ref the part's component, its element as `$el`", async () => {
        const model = modelOf();
        const root = ref<{ $el: HTMLElement } | null>(null);
        const handle = ref<{ $el: HTMLElement } | null>(null);
        mount(
            () =>
                h(
                    QueryBuilder.Root,
                    { model, ref: root },
                    {
                        default: () =>
                            h(QueryBuilder.Group, null, {
                                default: () =>
                                    h(QueryBuilder.Handle, {
                                        ref: handle,
                                        "aria-label": "Query",
                                    }),
                            }),
                    },
                ),
            { attachTo: document.body },
        );
        await flush();
        expect(root.value?.$el).toBe(part("root"));
        expect(handle.value?.$el).toBe(part("handle", "root"));
    });

    it('sets boolean data-* present or absent, never "false"', async () => {
        const model = modelOf();
        mountApp({ model });
        await flush();
        const group = part("group", "g1");
        expect(group.hasAttribute("data-not")).toBe(false);
        expect(group.hasAttribute("data-disabled")).toBe(false);
        fireEvent.click(part("not", "g1"));
        await flush();
        expect(group.getAttribute("data-not")).toBe("");
        expect(part("not", "g1").getAttribute("aria-pressed")).toBe("true");
        model.run("node.set-disabled", { nodeId: "g1", disabled: true });
        await flush();
        for (const element of document.querySelectorAll("*")) {
            for (const { name, value } of element.attributes) {
                if (name.startsWith("data-")) expect(value).not.toBe("false");
            }
        }
    });

    it("renders no text and no accessible name of its own", async () => {
        const model = modelOf();
        mount(
            view(
                "Bare",
                `<QueryBuilder.Root :model="model">
                    <QueryBuilder.Group>
                        <QueryBuilder.Handle />
                        <QueryBuilder.Combinator />
                        <QueryBuilder.Not />
                        <QueryBuilder.Rules v-slot="{ child }">
                            <QueryBuilder.Rule v-if="child.type === 'rule'" :node-id="child.id">
                                <QueryBuilder.Handle />
                            </QueryBuilder.Rule>
                        </QueryBuilder.Rules>
                    </QueryBuilder.Group>
                </QueryBuilder.Root>`,
                { props: ["model"] },
            ),
            { props: { model }, attachTo: document.body },
        );
        await flush();
        const root = part("root");
        expect(root.textContent).toBe("");
        expect(root.querySelector("[aria-label]")).toBeNull();
        expect(part("rules", "root").getAttribute("role")).toBe("list");
        expect(
            root.querySelectorAll(
                '[data-query-builder-part="item"][role="listitem"]',
            ),
        ).toHaveLength(3);
    });

    it("gives every element a part attribute and every node its path", async () => {
        mountApp({ model: modelOf() });
        await flush();
        for (const element of part("root").querySelectorAll("div, button")) {
            expect(element.hasAttribute("data-query-builder-part")).toBe(true);
        }
        expect(
            part("group", "root").getAttribute("data-query-builder-path"),
        ).toBe("/");
        expect(part("rule", "r3").getAttribute("data-query-builder-path")).toBe(
            "/2/0",
        );
    });

    it("disables a disabled group's controls and their subtree's", async () => {
        const model = modelOf();
        mountApp({ model });
        await flush();
        fireEvent.click(part("combinator", "g1"));
        expect(model.get("node-by", { id: "g1" })).toMatchObject({
            combinator: "and",
        });
        model.run("node.set-disabled", { nodeId: "g1", disabled: true });
        await flush();
        expect((part("combinator", "g1") as HTMLButtonElement).disabled).toBe(
            true,
        );
        expect((part("value", "r3") as HTMLInputElement).disabled).toBe(true);
        expect(part("rule", "r3").hasAttribute("data-disabled")).toBe(true);
        expect((part("value", "r1") as HTMLInputElement).disabled).toBe(false);
    });

    it("renders the root's slots again when they change (a dynamic slot)", async () => {
        const model = modelOf();
        mount(
            view(
                "Dynamic",
                `<QueryBuilder.Root :model="model">
                    <template v-if="flag" #default><span>A</span></template>
                    <template v-else #default><span>B</span></template>
                </QueryBuilder.Root>`,
                { props: ["model", "flag"] },
            ),
            { props: { model, flag: true }, attachTo: document.body },
        ).setProps({ flag: false });
        await flush();
        expect(part("root").textContent).toBe("B");
    });

    it("is a new query builder for a new model", async () => {
        const first = modelOf();
        const wrapper = mountApp({ model: first });
        await flush();
        const second = modelOf({
            version: 1,
            query: { type: "group", id: "other", combinator: "or", rules: [] },
        });
        await wrapper.setProps({ model: second });
        await flush();
        expect(part("group", "other").getAttribute("role")).toBe("group");
        expect(document.querySelector('[data-node-id="r1"]')).toBeNull();
        second.run("rule.add", { groupId: "other" });
        await flush();
        expect(part("rule", "new1")).toBeTruthy();
    });
});
