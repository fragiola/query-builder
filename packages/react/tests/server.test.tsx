// @vitest-environment node
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { App, modelOf } from "./query-builder";

// a server render has the part attributes and the roles (D8, D9): they come from the state alone
describe("a server render", () => {
    it("has the parts, the roles, the paths and the tab stop", () => {
        const html = renderToString(<App model={modelOf()} />);
        expect(html).toContain('data-query-builder-part="root"');
        expect(html).toMatch(/role="group"[^>]*data-query-builder-path="\/"/);
        expect(html).toContain('data-query-builder-path="/2/0"');
        expect(html).toContain('role="listitem"');
        expect(html).toMatch(
            /tabindex="0"[^>]*data-node-id="root"|data-node-id="root"[^>]*tabindex="0"/,
        );
    });
});
