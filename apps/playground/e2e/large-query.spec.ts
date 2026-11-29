import { expect, test } from "@playwright/test";

// The 1,000-rule scenario in a real browser: typing in one value re-renders that value's control
// only (H1), and the structure's keyboard and a keyboard move stay usable.

test("typing in one value of 1,000 renders that value's control only", async ({
    page,
}) => {
    await page.goto("/?scenario=large-query");
    const value = page.locator(
        '[data-query-builder-part="value"][data-node-id="g5r50"]',
    );
    await expect(value).toBeVisible();
    const count = async () => {
        await page.getByRole("button", { name: "Count renders" }).click();
        return Number(await page.getByTestId("renders").textContent());
    };
    const before = await count();
    await value.fill("x");
    await value.pressSequentially("yz", { delay: 5 });
    await expect(value).toBeFocused();
    // StrictMode renders twice: three keystrokes, two renders each
    expect((await count()) - before).toBeLessThanOrEqual(6);
});

test("moves a rule across groups from the keyboard", async ({ page }) => {
    await page.goto("/?scenario=large-query");
    const handle = page.locator(
        '[data-query-builder-part="handle"][data-node-id="g0r99"]',
    );
    await handle.focus();
    await page.keyboard.press("Space");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(
        page.locator(
            '[data-query-builder-part="rules"][data-node-id="g1"] > [data-node-id="g0r99"]',
        ),
    ).toHaveCount(1);
    await expect(page.locator(":focus")).toHaveAttribute(
        "data-node-id",
        "g0r99",
    );
});
