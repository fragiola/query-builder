// Render-count gates (H1, H5, D5), packages/react's and packages/vue's in Angular: typing in one
// rule's value renders that rule's value control only (its other controls, its siblings and its
// ancestors keep their views), reads the parts of that rule only and writes no attribute anywhere;
// adding or removing a rule renders no sibling.
import { fireEvent } from "@testing-library/dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { countRenders, flat, modelOf, mountApp, part } from "./query-builder";

/** The nodes whose part attributes the engine was asked for since the last reset. */
const reads = vi.hoisted(() => new Set<string>());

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
                get: (key: string, payload?: { nodeId?: string }) => {
                    if (key === "part-attributes-by") {
                        reads.add(payload?.nodeId ?? "");
                    }
                    return (engine.get as (k: string, p?: unknown) => unknown)(
                        key,
                        payload,
                    );
                },
            };
        },
    };
});

/** The attributes written for `run`, as `<node id> <attribute>`. */
async function writes(run: () => Promise<unknown>): Promise<string[]> {
    const seen: string[] = [];
    const observer = new MutationObserver((records) => {
        for (const record of records) {
            const element = record.target as Element;
            seen.push(
                `${element.getAttribute("data-node-id")} ${record.attributeName}`,
            );
        }
    });
    observer.observe(document.body, { attributes: true, subtree: true });
    await run();
    observer.takeRecords();
    observer.disconnect();
    return seen.sort();
}

beforeEach(() => reads.clear());

describe("H1: an edit of one rule's value", () => {
    it("renders that rule's value control only, in a 1,000-rule query", async () => {
        const model = modelOf(flat(1000));
        await mountApp({ model });
        const input = part("value", "r500") as HTMLInputElement;
        reads.clear();
        let count: Record<string, number> = {};
        const written = await writes(async () => {
            count = await countRenders(() => {
                input.value = "typed";
                fireEvent.input(input);
            });
        });
        expect(input.value).toBe("typed");
        expect(model.get("node-by", { id: "r500" })).toMatchObject({
            value: "typed",
        });
        // Angular marks the component of a template listener and its ancestors for check: their
        // templates run once, unchanged; no sibling renders
        expect(count).toEqual({ AppGroup: 1, AppRule: 1, ValueInput: 1 });
        // the parts of the edited rule and its ancestors are read again (O(depth)), no sibling's
        expect([...reads].sort()).toEqual(["r500", "root"]);
        expect(written).toEqual([]);
    });

    it("renders that rule's value control only for a command, in a 1,000-rule query", async () => {
        const model = modelOf(flat(1000));
        await mountApp({ model });
        reads.clear();
        const count = await countRenders(() => {
            model.run("rule.set-value", { ruleId: "r500", value: "typed" });
        });
        expect((part("value", "r500") as HTMLInputElement).value).toBe("typed");
        expect(count).toEqual({ ValueInput: 1 });
        expect([...reads].sort()).toEqual(["r500", "root"]);
    });

    it("renders no ancestor group for an edit deep inside", async () => {
        const model = modelOf();
        await mountApp({ model });
        reads.clear();
        const count = await countRenders(() => {
            model.run("rule.set-value", { ruleId: "r3", value: false });
        });
        expect(count).toEqual({ ValueInput: 1 });
        expect([...reads].sort()).toEqual(["g1", "r3", "root"]);
    });

    it("writes the rule's attribute too when the edit changes its validity", async () => {
        const model = modelOf();
        await mountApp({ model });
        let count: Record<string, number> = {};
        const written = await writes(async () => {
            count = await countRenders(() => {
                model.run("rule.set-value", { ruleId: "r1", value: "" });
            });
        });
        expect(part("rule", "r1").hasAttribute("data-invalid")).toBe(true);
        expect(part("value", "r1").getAttribute("aria-invalid")).toBe("true");
        expect(count).toEqual({ ValueInput: 1 });
        expect(written).toEqual(["r1 aria-invalid", "r1 data-invalid"]);
    });
});

describe("H5: adding and removing a rule", () => {
    it("renders the new rule only, no sibling", async () => {
        const model = modelOf(flat(100));
        await mountApp({ model });
        reads.clear();
        const count = await countRenders(() => {
            model.run("rule.add", { groupId: "root" });
        });
        expect(
            document.querySelectorAll('[data-query-builder-part="rule"]'),
        ).toHaveLength(101);
        // the new child's rule and its controls: once each
        expect(count).toEqual({
            AppRule: 1,
            FieldSelect: 1,
            OperatorSelect: 1,
            ValueInput: 1,
        });
        // the group (its children) and the new rule, no sibling
        expect([...reads].sort()).toEqual(["new1", "root"]);
    });

    it("renders no sibling when the last rule goes", async () => {
        const model = modelOf(flat(100));
        await mountApp({ model });
        reads.clear();
        let count: Record<string, number> = {};
        const written = await writes(async () => {
            count = await countRenders(() => {
                model.run("node.remove", { nodeId: "r99" });
            });
        });
        expect(count).toEqual({});
        expect(written).toEqual([]);
        expect([...reads]).toEqual(["root"]);
    });

    it("writes only the paths of the rules whose place changed when one before them goes", async () => {
        const model = modelOf(flat(5));
        await mountApp({ model });
        let count: Record<string, number> = {};
        const written = await writes(async () => {
            count = await countRenders(() => {
                model.run("node.remove", { nodeId: "r1" });
            });
        });
        // r2, r3 and r4 moved up: their element carries the new path, nothing renders
        expect(count).toEqual({});
        expect(written).toEqual([
            "r2 data-query-builder-path",
            "r3 data-query-builder-path",
            "r4 data-query-builder-path",
        ]);
        expect(part("rule", "r2").getAttribute("data-query-builder-path")).toBe(
            "/1",
        );
    });
});
