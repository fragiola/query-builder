import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

// The library's own behaviour in a real browser, on the unstyled fixture (fixtures/bare): the
// structure's keyboard (D8), drag and drop by pointer and by keyboard (D11), the focus kept while
// typing, and accessibility (axe).

const ROOT = '[data-query-builder-part="root"]';
const handle = (page: Page, nodeId: string) =>
    page.locator(
        `[data-query-builder-part="handle"][data-node-id="${nodeId}"]`,
    );
const focusedNode = (page: Page) =>
    page.evaluate(
        () => (document.activeElement as HTMLElement | null)?.dataset.nodeId,
    );
const order = (page: Page, groupId: string) =>
    page
        .locator(
            `[data-query-builder-part="rules"][data-node-id="${groupId}"] > [data-query-builder-part="item"]`,
        )
        .evaluateAll((items) =>
            items.map((item) => item.getAttribute("data-node-id")),
        );

test.beforeEach(async ({ page }) => {
    await page.goto("/fixtures/bare/");
    await expect(page.locator(ROOT)).toBeVisible();
});

test("axe finds no violation", async ({ page }) => {
    const results = await new AxeBuilder({ page }).include(ROOT).analyze();
    expect(results.violations.map((violation) => violation.id)).toEqual([]);
});

test("the structure has one tab stop, and the arrows, Home and End move over the nodes", async ({
    page,
}) => {
    await expect(
        page.locator('[data-query-builder-part="handle"][tabindex="0"]'),
    ).toHaveCount(1);
    await handle(page, "root").focus();
    for (const [key, nodeId] of [
        ["ArrowDown", "r1"],
        ["ArrowDown", "r2"],
        ["End", "r3"],
        ["ArrowLeft", "g1"],
        ["ArrowRight", "r3"],
        ["ArrowUp", "g1"],
        ["Home", "root"],
    ] as const) {
        await page.keyboard.press(key);
        expect(await focusedNode(page), key).toBe(nodeId);
    }
    // Tab leaves the structure for the controls: one stop for the handles
    await page.keyboard.press("Tab");
    expect(await focusedNode(page)).toBe("root");
    await expect(page.locator(":focus")).toHaveAttribute(
        "data-query-builder-part",
        "combinator",
    );
});

test("moves a rule into a group from the keyboard and keeps its handle focused", async ({
    page,
}) => {
    await handle(page, "r1").focus();
    await page.keyboard.press("Space");
    await expect(page.getByTestId("announcer")).toHaveText(
        /grab r1|drag-over r1/,
    );
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    expect(await order(page, "g1")).toContain("r1");
    expect(await focusedNode(page)).toBe("r1");
});

test("drags a rule by its handle below another, with the drop indicator on the way", async ({
    page,
}) => {
    const from = await handle(page, "r1").boundingBox();
    const target = await page
        .locator('[data-query-builder-part="rule"][data-node-id="r2"]')
        .boundingBox();
    if (!from || !target) throw new Error("no boxes");
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(from.x + 10, from.y + 10, { steps: 3 });
    await page.mouse.move(target.x + 40, target.y + target.height * 0.8, {
        steps: 8,
    });
    await expect(
        page.locator(
            '[data-query-builder-part="drop-indicator"][data-node-id="r2"]',
        ),
    ).toHaveAttribute("data-position", "after");
    await page.mouse.up();
    expect(await order(page, "root")).toEqual(["r2", "r1", "g1"]);
    await expect(
        page.locator('[data-query-builder-part="drop-indicator"]'),
    ).toHaveCount(0);
});

test("keeps the focus in a value while typing, and after a removal moves it to the next node", async ({
    page,
}) => {
    const value = page.locator(
        '[data-query-builder-part="value"][data-node-id="r1"]',
    );
    await value.fill("");
    await value.pressSequentially("typed without losing the focus", {
        delay: 5,
    });
    await expect(value).toBeFocused();
    await expect(value).toHaveValue("typed without losing the focus");
    await page.getByRole("button", { name: "Remove r1" }).click();
    expect(await focusedNode(page)).toBe("r2");
    await page.getByRole("button", { name: "Add rule to root" }).click();
    await expect(page.locator('[data-query-builder-part="rule"]')).toHaveCount(
        3,
    );
    expect(await focusedNode(page)).not.toBe("r2");
});
