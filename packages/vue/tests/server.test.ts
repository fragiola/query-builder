// @vitest-environment node
import { describe, expect, it } from "vitest";
import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import { App, modelOf } from "./query-builder";

// a server render has the part attributes and the roles (D8, D9): they come from the state alone,
// and it subscribes to nothing (the subscriptions start before a mount, which a server never does)
describe("a server render", () => {
    it("has the parts, the roles, the paths and the tab stop", async () => {
        const model = modelOf();
        const html = await renderToString(
            createSSRApp(() => h(App, { model })),
        );
        expect(html).toContain('data-query-builder-part="root"');
        expect(html).toMatch(/role="group"[^>]*data-query-builder-path="\/"/);
        expect(html).toContain('data-query-builder-path="/2/0"');
        expect(html).toContain('role="listitem"');
        expect(html).toMatch(
            /tabindex="0"[^>]*data-node-id="root"|data-node-id="root"[^>]*tabindex="0"/,
        );
    });
});
