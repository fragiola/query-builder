// A view change of the engine (a focus move, a drag's step) reads the attributes of the nodes it
// concerns only, not of every node, and renders no app component.
import { fireEvent } from "@testing-library/dom";
import { describe, expect, it, vi } from "vitest";
import {
    countRenders,
    flat,
    modelOf,
    mountApp,
    part,
    settle,
} from "./query-builder";

const reads = vi.hoisted(() => ({ count: 0 }));

vi.mock("@fragiola/query-builder", async (original) => {
    const actual = await original<typeof import("@fragiola/query-builder")>();
    return {
        ...actual,
        createQueryBuilderEngine: (
            ...args: Parameters<typeof actual.createQueryBuilderEngine>
        ) => {
            const engine = actual.createQueryBuilderEngine(...args);
            return {
                ...engine,
                get: (key: string, payload?: unknown) => {
                    reads.count++;
                    return (engine.get as (k: string, p?: unknown) => unknown)(
                        key,
                        payload,
                    );
                },
            };
        },
    };
});

describe("a view change of the engine", () => {
    it("writes the two handles of a focus move, and reads only their nodes' parts", async () => {
        await mountApp({ model: modelOf(flat(1000)) });
        part("handle", "r10").focus();
        await settle();
        reads.count = 0;
        const count = await countRenders(() => {
            fireEvent.keyDown(part("handle", "r10"), { key: "ArrowDown" });
        });
        expect(document.activeElement).toBe(part("handle", "r11"));
        expect(part("handle", "r11").getAttribute("tabindex")).toBe("0");
        expect(part("handle", "r10").getAttribute("tabindex")).toBe("-1");
        // the key went to the root's element (the engine's listener): no app template ran
        expect(count).toEqual({});
        // the parts of r10, r11 and the root (a constant), not the 1,000 rules'
        expect(reads.count).toBeLessThan(40);
    });
});
