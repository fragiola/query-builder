import { describe, expect, it } from "vitest";
import { slugOf } from "../src/shell/catalog";

// The catalog reads its entries through Vite's globs (only under Vite); its key parsing is plain.
describe("the playground's catalog", () => {
    it("names an example by its folder and a scenario or a meta by its file", () => {
        expect(
            slugOf("../../../../examples/react/src/examples/basic/index.tsx"),
        ).toBe("basic");
        expect(slugOf("../scenarios/large-query.tsx")).toBe("large-query");
        expect(
            slugOf("../../../../examples/shared/src/meta/undo-redo.ts"),
        ).toBe("undo-redo");
    });
});
