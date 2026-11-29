// The primitive contract in Angular's terms (../guidelines/components/primitives.md#in-vue-and-angular):
// the directives sit on the consumer's own elements (their tags, attributes and classes kept), the
// state comes through `exportAs` signals, a template reference is the host element, boolean
// `data-*` present or absent, and no text or accessible name of the library's own.
import {
    ChangeDetectionStrategy,
    Component,
    type ElementRef,
    input,
    viewChild,
} from "@angular/core";
import { fireEvent } from "@testing-library/dom";
import { describe, expect, it } from "vitest";
import {
    injectRuleValue,
    QUERY_BUILDER,
    type QueryBuilderCombinator,
    type QueryBuilderModel,
} from "../src/public-api";
import { modelOf, mountApp, part, settle } from "./query-builder";

@Component({
    selector: "own-elements",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER],
    template: `<section [queryBuilderRoot]="model()" class="qb">
        <fieldset queryBuilderGroup id="the-group" data-extra="1" #group="queryBuilderGroup"
            [attr.data-combinator]="group.state().combinator">
            <button queryBuilderCombinator #c="queryBuilderCombinator" #button
                [class]="'c-' + c.state().combinator" (click)="clicked(c.state().combinator)">
                {{ c.state().combinator }}
            </button>
            <ul queryBuilderRules class="rules">
                <li *queryBuilderChild="let child" [queryBuilderItem]="child" class="item">
                    @if (child.type === "rule") {
                        <div [queryBuilderRule]="child.id"><button queryBuilderHandle></button></div>
                    }
                </li>
            </ul>
        </fieldset>
    </section>`,
})
class OwnElements {
    readonly model = input.required<QueryBuilderModel>();
    readonly button =
        viewChild.required<ElementRef<HTMLButtonElement>>("button");
    readonly combinator = viewChild.required<QueryBuilderCombinator>("c");
    readonly seen: string[] = [];
    clicked(combinator: string) {
        this.seen.push(combinator);
    }
}

@Component({
    selector: "bare-app",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER],
    template: `<div [queryBuilderRoot]="model()">
        <div queryBuilderGroup>
            <button queryBuilderHandle></button>
            <button queryBuilderCombinator></button>
            <button queryBuilderNot></button>
            <div queryBuilderRules>
                <div *queryBuilderChild="let child" [queryBuilderItem]="child">
                    @if (child.type === "rule") {
                        <div queryBuilderRule><button queryBuilderHandle></button></div>
                    }
                </div>
            </div>
        </div>
    </div>`,
})
class Bare {
    readonly model = input.required<QueryBuilderModel>();
}

@Component({
    selector: "value-of",
    imports: [QUERY_BUILDER],
    template: `<span>{{ value.state().value }}</span>`,
})
class ValueOf {
    readonly value = injectRuleValue();
}

@Component({
    selector: "same-element",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER, ValueOf],
    template: `<div [queryBuilderRoot]="model()">
        <div queryBuilderGroup>
            <div queryBuilderRules>
                <div *queryBuilderChild="let child" [queryBuilderItem]="child" queryBuilderRule></div>
            </div>
        </div>
        <value-of [queryBuilderRule]="'r2'" />
    </div>`,
})
class SameElement {
    readonly model = input.required<QueryBuilderModel>();
}

describe("the primitive contract", () => {
    it("reads the node of a part on its own element: a rule on its item's, a component hosting a rule", async () => {
        await mountApp({ model: modelOf() }, SameElement);
        const rules = document.querySelectorAll(
            '[data-query-builder-part="rule"]',
        );
        // each item's element is its child's rule (g1's too, here), then the component's r2
        expect(
            [...rules].map((rule) => rule.getAttribute("data-node-id")),
        ).toEqual(["r1", "r2", "g1", "r2"]);
        expect(document.querySelector("value-of")?.textContent).toBe("30");
    });

    it("sits on the consumer's elements: their tags, attributes and classes are kept", async () => {
        const fixture = await mountApp({ model: modelOf() }, OwnElements);
        expect(part("root").tagName).toBe("SECTION");
        expect(part("root").className).toBe("qb");
        const group = part("group", "root");
        expect(group.tagName).toBe("FIELDSET");
        expect(group.id).toBe("the-group");
        expect(group.getAttribute("data-extra")).toBe("1");
        expect(group.getAttribute("role")).toBe("group");
        expect(group.getAttribute("data-combinator")).toBe("and");
        expect(part("rules", "root").tagName).toBe("UL");
        expect(part("rules", "root").className).toBe("rules");
        const items = document.querySelectorAll('li[role="listitem"].item');
        expect(items).toHaveLength(3);
        // a template reference is the host element, `#c="queryBuilderCombinator"` the directive
        const { button, combinator } = fixture.componentInstance;
        expect(button().nativeElement).toBe(part("combinator", "root"));
        expect(combinator().state().combinator).toBe("and");
    });

    it("runs its own click before the app's, and gives the state through exportAs", async () => {
        const fixture = await mountApp({ model: modelOf() }, OwnElements);
        const combinator = part("combinator", "root");
        expect(combinator.className).toBe("c-and");
        fireEvent.click(combinator);
        await settle();
        // the command ran first: the app's handler read the new combinator
        expect(fixture.componentInstance.seen).toEqual(["or"]);
        expect(combinator.className).toBe("c-or");
        expect(combinator.textContent?.trim()).toBe("or");
        expect(part("group", "root").getAttribute("data-combinator")).toBe(
            "or",
        );
    });

    it('sets boolean data-* present or absent, never "false"', async () => {
        const model = modelOf();
        await mountApp({ model });
        const group = part("group", "g1");
        expect(group.hasAttribute("data-not")).toBe(false);
        expect(group.hasAttribute("data-disabled")).toBe(false);
        fireEvent.click(part("not", "g1"));
        await settle();
        expect(group.getAttribute("data-not")).toBe("");
        expect(part("not", "g1").getAttribute("aria-pressed")).toBe("true");
        model.run("node.set-disabled", { nodeId: "g1", disabled: true });
        await settle();
        for (const element of document.querySelectorAll("*")) {
            for (const { name, value } of element.attributes) {
                if (name.startsWith("data-")) expect(value).not.toBe("false");
            }
        }
    });

    it("renders no text and no accessible name of its own", async () => {
        await mountApp({ model: modelOf() }, Bare);
        const root = part("root");
        expect(root.textContent?.trim()).toBe("");
        expect(root.querySelector("[aria-label]")).toBeNull();
        expect(part("rules", "root").getAttribute("role")).toBe("list");
        expect(
            root.querySelectorAll(
                '[data-query-builder-part="item"][role="listitem"]',
            ),
        ).toHaveLength(3);
        // its buttons are buttons, whatever the form they are in
        for (const button of root.querySelectorAll("button")) {
            expect(button.getAttribute("type")).toBe("button");
        }
    });

    it("gives every element a part attribute and every node its path", async () => {
        await mountApp({ model: modelOf() });
        for (const element of part("root").querySelectorAll(
            "div, button, input, select",
        )) {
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
        await mountApp({ model });
        fireEvent.click(part("combinator", "g1"));
        await settle();
        expect(model.get("node-by", { id: "g1" })).toMatchObject({
            combinator: "and",
        });
        model.run("node.set-disabled", { nodeId: "g1", disabled: true });
        await settle();
        expect((part("combinator", "g1") as HTMLButtonElement).disabled).toBe(
            true,
        );
        expect((part("value", "r3") as HTMLInputElement).disabled).toBe(true);
        expect(part("rule", "r3").hasAttribute("data-disabled")).toBe(true);
        expect((part("value", "r1") as HTMLInputElement).disabled).toBe(false);
        model.run("node.set-disabled", { nodeId: "g1", disabled: false });
        await settle();
        expect((part("value", "r3") as HTMLInputElement).disabled).toBe(false);
    });

    it("is a new query builder for a new model", async () => {
        const fixture = await mountApp({ model: modelOf() });
        const second = modelOf({
            version: 1,
            query: { type: "group", id: "other", combinator: "or", rules: [] },
        });
        fixture.componentRef.setInput("model", second);
        await settle();
        expect(part("group", "other").getAttribute("role")).toBe("group");
        expect(document.querySelector('[data-node-id="r1"]')).toBeNull();
        second.run("rule.add", { groupId: "other" });
        await settle();
        expect(part("rule", "new1")).toBeTruthy();
    });

    it("keeps the tab stop on a focused handle when another model shares its node", async () => {
        const fixture = await mountApp({ model: modelOf() });
        part("handle", "r2").focus();
        await settle();
        fixture.componentRef.setInput("model", modelOf());
        await settle();
        expect(document.activeElement).toBe(part("handle", "r2"));
        expect(part("handle", "r2").getAttribute("tabindex")).toBe("0");
        expect(part("handle", "root").getAttribute("tabindex")).toBe("-1");
    });

    it("fails a part outside its root with a message", async () => {
        @Component({
            selector: "outside-root",
            imports: [QUERY_BUILDER],
            template: `<div queryBuilderGroup></div>`,
        })
        class Outside {}
        await expect(mountApp({}, Outside)).rejects.toThrow(
            /inside \[queryBuilderRoot\]/,
        );
    });
});
