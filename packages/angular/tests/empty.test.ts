// `*queryBuilderEmpty` in Angular (Epic #26, Issue #25), packages/react's tests: a group's empty
// state, its element there only while the group has no children, beside the list, with its part
// attributes, a nested group's by its input, the app's element and classes kept, the focus after
// adding from it, and render counts.
import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { fireEvent } from "@testing-library/dom";
import { describe, expect, it } from "vitest";
import type { QueryBuilderModel } from "../src/public-api";
import { QUERY_BUILDER } from "../src/public-api";
import {
    countRenders,
    flat,
    modelOf,
    mountApp,
    part,
    settle,
} from "./query-builder";

const empties = () =>
    document.querySelectorAll('[data-query-builder-part="empty"]');

@Component({
    selector: "own-empties",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER],
    template: `<div [queryBuilderRoot]="model()">
        <div queryBuilderGroup>
            <section *queryBuilderEmpty="'g1'; let empty" class="nested" [attr.data-group]="empty.nodeId">g1 is empty</section>
            <aside *queryBuilderEmpty>the root is empty</aside>
        </div>
    </div>`,
})
class OwnEmpties {
    readonly model = input.required<QueryBuilderModel>();
}

describe("*queryBuilderEmpty", () => {
    it("renders its element only while its group is empty", async () => {
        const model = modelOf(flat(1));
        await mountApp({ model });
        expect(empties()).toHaveLength(0);
        model.run("node.remove", { nodeId: "r0" });
        await settle();
        expect(part("empty", "root").textContent).toBe("No rules. Add rule");
        model.run("rule.add", { groupId: "root" });
        await settle();
        expect(empties()).toHaveLength(0);
    });

    it("carries its part attributes, and sits beside the list, never in it", async () => {
        const model = modelOf(flat(0));
        model.run("node.set-disabled", { nodeId: "root", disabled: true });
        await mountApp({ model });
        const empty = part("empty", "root");
        expect(empty.tagName).toBe("P");
        expect(empty.getAttribute("data-query-builder-path")).toBe("/");
        expect(empty.hasAttribute("data-disabled")).toBe(true);
        expect(empty.hasAttribute("role")).toBe(false);
        expect(empty.closest('[role="list"]')).toBeNull();
        expect(empty.parentElement).toBe(part("group", "root"));
        model.run("node.set-disabled", { nodeId: "root", disabled: false });
        await settle();
        expect(part("empty", "root").hasAttribute("data-disabled")).toBe(false);
    });

    it("targets a nested group by its input, keeps the app's element, classes and context", async () => {
        const model = modelOf();
        await mountApp({ model }, OwnEmpties);
        expect(empties()).toHaveLength(0);
        model.run("node.remove", { nodeId: "r3" });
        await settle();
        const nested = part("empty", "g1");
        expect(nested.tagName).toBe("SECTION");
        expect(nested.className).toBe("nested");
        expect(nested.getAttribute("data-group")).toBe("g1");
        expect(nested.textContent).toBe("g1 is empty");
        expect(empties()).toHaveLength(1);
    });

    it("hands the focus to the new rule's handle after adding from it", async () => {
        await mountApp({ model: modelOf(flat(0)) });
        const add = part("empty", "root").querySelector("button");
        add?.focus();
        fireEvent.click(add as HTMLButtonElement);
        await settle();
        await settle();
        expect(empties()).toHaveLength(0);
        const handle = document.activeElement;
        expect(handle?.getAttribute("data-query-builder-part")).toBe("handle");
        expect(handle?.getAttribute("data-node-id")).toBe("new1");
    });
});

describe("*queryBuilderEmpty render counts", () => {
    it("renders 0 times for a second rule, a removal of one of two and an edit", async () => {
        const model = modelOf(flat(1));
        await mountApp({ model });
        for (const step of [
            () => model.run("rule.add", { groupId: "root" }),
            () => model.run("rule.set-value", { ruleId: "r0", value: "x" }),
            () => model.run("node.remove", { nodeId: "r0" }),
        ]) {
            const count = await countRenders(() => void step());
            expect(count.AppEmpty).toBeUndefined();
            expect(count.AppGroup).toBeUndefined();
        }
    });

    it("renders once for the empty to non-empty transition, and back", async () => {
        const model = modelOf(flat(0));
        await mountApp({ model });
        const added = await countRenders(
            () => void model.run("rule.add", { groupId: "root" }),
        );
        expect(added.AppEmpty).toBeUndefined();
        expect(empties()).toHaveLength(0);
        const removed = await countRenders(
            () => void model.run("node.remove", { nodeId: "new1" }),
        );
        expect(removed.AppEmpty).toBe(1);
        expect(empties()).toHaveLength(1);
    });
});
