// The primitive contract (../guidelines/components/primitives.md): `render` as an element or a
// function, forwarded props and composed handlers, `className`/`style` from the state, `ref` as a
// plain prop, boolean `data-*` present or absent, and no text or accessible name of its own.
import { act, fireEvent, render } from "@testing-library/react";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { QueryBuilder } from "../src/index";
import { App, modelOf, part, renderChild } from "./query-builder";

describe("the primitive contract", () => {
    it("renders a `render` element with its props merged, and a `render` function with the state", () => {
        const model = modelOf();
        render(
            <QueryBuilder.Root model={model} render={<section />}>
                <QueryBuilder.Group
                    render={(props, state) => (
                        <fieldset
                            {...props}
                            data-combinator={state.combinator}
                        />
                    )}
                >
                    <QueryBuilder.Rules>{renderChild}</QueryBuilder.Rules>
                </QueryBuilder.Group>
            </QueryBuilder.Root>,
        );
        expect(part("root").tagName).toBe("SECTION");
        const group = part("group", "root");
        expect(group.tagName).toBe("FIELDSET");
        expect(group.getAttribute("data-combinator")).toBe("and");
        expect(group.getAttribute("role")).toBe("group");
    });

    it("forwards props, composes handlers (internal first) and resolves className and style", () => {
        const model = modelOf();
        const order: string[] = [];
        let commands = 0;
        model.use((_, next) => {
            commands++;
            return next();
        });
        render(
            <QueryBuilder.Root model={model}>
                <QueryBuilder.Group id="the-group" data-extra="1">
                    <QueryBuilder.Combinator
                        className={(state) => `c-${state.combinator}`}
                        style={(state) => ({
                            opacity: state.disabled ? 0.5 : 1,
                        })}
                        onClick={() => {
                            order.push(`app:${commands}`);
                        }}
                    />
                </QueryBuilder.Group>
            </QueryBuilder.Root>,
        );
        const group = part("group", "root");
        expect(group.id).toBe("the-group");
        expect(group.getAttribute("data-extra")).toBe("1");
        const combinator = part("combinator", "root");
        expect(combinator.className).toBe("c-and");
        expect(combinator.style.opacity).toBe("1");
        fireEvent.click(combinator);
        // the command ran before the app's handler
        expect(order).toEqual(["app:1"]);
        expect(combinator.className).toBe("c-or");
    });

    it("takes `ref` as a plain prop, merged with its own", () => {
        const model = modelOf();
        const ref = React.createRef<HTMLElement>();
        const handle = vi.fn();
        render(
            <QueryBuilder.Root model={model} ref={ref}>
                <QueryBuilder.Group>
                    <QueryBuilder.Handle ref={handle} aria-label="Query" />
                </QueryBuilder.Group>
            </QueryBuilder.Root>,
        );
        expect(ref.current).toBe(part("root"));
        expect(handle).toHaveBeenCalledWith(part("handle", "root"));
    });

    it('sets boolean data-* present or absent, never "false"', () => {
        const model = modelOf();
        render(<App model={model} />);
        const group = part("group", "g1");
        expect(group.hasAttribute("data-not")).toBe(false);
        expect(group.hasAttribute("data-disabled")).toBe(false);
        fireEvent.click(part("not", "g1"));
        expect(group.getAttribute("data-not")).toBe("");
        expect(part("not", "g1").getAttribute("aria-pressed")).toBe("true");
        act(() => {
            model.run("node.set-disabled", { nodeId: "g1", disabled: true });
        });
        for (const element of document.querySelectorAll("*")) {
            for (const { name, value } of element.attributes) {
                if (name.startsWith("data-")) expect(value).not.toBe("false");
            }
        }
    });

    it("renders no text and no accessible name of its own", () => {
        const model = modelOf();
        render(
            <QueryBuilder.Root model={model}>
                <QueryBuilder.Group>
                    <QueryBuilder.Handle />
                    <QueryBuilder.Combinator />
                    <QueryBuilder.Not />
                    <QueryBuilder.Rules>
                        {(child) =>
                            child.type === "rule" ? (
                                <QueryBuilder.Rule nodeId={child.id}>
                                    <QueryBuilder.Handle />
                                </QueryBuilder.Rule>
                            ) : null
                        }
                    </QueryBuilder.Rules>
                </QueryBuilder.Group>
            </QueryBuilder.Root>,
        );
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

    it("gives every element a part attribute and every node its path", () => {
        const model = modelOf();
        render(<App model={model} />);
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

    it("disables a disabled group's controls and their subtree's", () => {
        const model = modelOf();
        render(<App model={model} />);
        fireEvent.click(part("combinator", "g1"));
        expect(model.get("node-by", { id: "g1" })).toMatchObject({
            combinator: "and",
        });
        act(() => {
            model.run("node.set-disabled", { nodeId: "g1", disabled: true });
        });
        expect((part("combinator", "g1") as HTMLButtonElement).disabled).toBe(
            true,
        );
        expect((part("value", "r3") as HTMLInputElement).disabled).toBe(true);
        expect(part("rule", "r3").hasAttribute("data-disabled")).toBe(true);
        expect((part("value", "r1") as HTMLInputElement).disabled).toBe(false);
    });
});
