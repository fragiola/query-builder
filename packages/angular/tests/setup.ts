import "@angular/compiler";
import { setupTestBed } from "@analogjs/vitest-angular/setup-testbed";
import { afterEach } from "vitest";

// zoneless, as an Angular 22 app is by default; every fixture is destroyed after its test
setupTestBed({
    zoneless: true,
    errorOnUnknownElements: true,
    errorOnUnknownProperties: true,
});
afterEach(() => {
    document.body.innerHTML = "";
});

/** The height of a node's row in the tests' fake layout. */
export const ROW = 20;

// packages/react's fake layout. jsdom lays nothing out: every rule and group gets a rect from its
// place among the nodes in document order (one 20 px row each, a group's rows spanning its own row
// and its children's), so the engine's hit-testing works as in a browser
Object.defineProperty(HTMLElement.prototype, "getBoundingClientRect", {
    configurable: true,
    value: function getBoundingClientRect(this: HTMLElement) {
        const root = this.closest('[data-query-builder-part="root"]');
        const selector =
            '[data-query-builder-part="rule"],[data-query-builder-part="group"]';
        const nodes = root ? [...root.querySelectorAll(selector)] : [];
        const index = nodes.indexOf(this);
        const inside = index < 0 ? 0 : this.querySelectorAll(selector).length;
        const top = Math.max(index, 0) * ROW;
        const height = index < 0 ? 0 : (inside + 1) * ROW;
        return {
            top,
            left: 0,
            width: 400,
            height,
            right: 400,
            bottom: top + height,
            x: 0,
            y: top,
            toJSON: () => ({}),
        };
    },
});
