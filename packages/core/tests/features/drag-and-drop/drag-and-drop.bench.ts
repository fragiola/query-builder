// @vitest-environment jsdom
// H6 (AGENTS.md, Hot paths): a drag frame on a 500-rule query, a pointermove and the frame it asks
// for (the target from the rects measured at the start, `model.can` on it), ≤ 1 ms: the core's work,
// not the rendering (the harness does not render again).
import { describe, test } from "vitest";
import { dragAndDrop } from "../../../src/features/drag-and-drop/index";
import { report } from "../../bench/report";
import { mount } from "../../engine/harness";
import { bigQuery, modelOf } from "../../fixture";

describe("the drag's hot path", () => {
    test("H6: a pointermove and its frame on a 500-rule query", async ({
        bench,
    }) => {
        let frame: FrameRequestCallback | undefined;
        window.requestAnimationFrame = (callback) => {
            frame = callback;
            return 1;
        };
        const m = mount(modelOf(bigQuery(500, 5)), [dragAndDrop()], false);
        const move = (y: number) =>
            m.root.dispatchEvent(
                new PointerEvent("pointermove", {
                    bubbles: true,
                    pointerId: 1,
                    clientX: 200,
                    clientY: y,
                }),
            );
        m.part("handle", "r1").dispatchEvent(
            new PointerEvent("pointerdown", {
                bubbles: true,
                pointerId: 1,
                isPrimary: true,
                button: 0,
                clientX: 200,
                clientY: 30,
            }),
        );
        move(60);
        let y = 0;
        const result = await bench("H6 drag frame", () => {
            y = (y + 37) % 10_000;
            move(y);
            const run = frame;
            frame = undefined;
            run?.(0);
        }).run();
        report("H6 drag frame, 500 rules", result, 1);
        m.unmount();
    });
});
