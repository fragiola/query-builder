// A view change of the engine (a focus move, a drag's step) reads the attributes of the nodes it
// concerns only, not of every node: the engine's reads are counted through a copy of it.
import { act, fireEvent, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { App, flat, modelOf, part } from "./query-builder";
import { countRenders } from "./render-counter";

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
    it("re-renders the two handles of a focus move, and reads only their nodes' parts", () => {
        render(<App model={modelOf(flat(1000))} />);
        act(() => part("handle", "r10").focus());
        reads.count = 0;
        const count = countRenders(() => {
            fireEvent.keyDown(part("handle", "r10"), { key: "ArrowDown" });
        });
        expect(document.activeElement).toBe(part("handle", "r11"));
        expect(count.byName).toEqual({ Handle: 2 });
        // the parts of r10, r11 and the root (a constant), not the 1,000 rules'
        expect(reads.count).toBeLessThan(40);
    });
});
