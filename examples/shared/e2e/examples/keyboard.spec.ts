import { expect, type Page, test } from "@playwright/test";
import { childIds, focused, group, openExample, part, rule } from "../helpers";

// keyboard (D8): the structure is one tab stop over the handles; the arrows, Home and End move the
// roving focus in document order (root, member, plans, pro, team, age); the focus follows an add
// and a removal; the engine's announcements reach the app's live region.

const focusedNode = async (page: Page) => (await focused(page)).nodeId;

test("the structure is one tab stop, and Tab reaches it", async ({ page }) => {
    const stage = await openExample(page, "keyboard");
    const handles = part(stage, "handle");
    await expect(handles).toHaveCount(6);
    await expect(
        part(stage, "handle").and(stage.locator('[tabindex="0"]')),
    ).toHaveCount(1);
    await expect(part(stage, "handle", "root")).toHaveAttribute(
        "tabindex",
        "0",
    );
    await expect(part(stage, "handle", "root")).toHaveAccessibleName("Query");
    await expect(part(stage, "handle", "age")).toHaveAccessibleName(
        "Rule: Age",
    );

    await page.locator("body").focus();
    await page.keyboard.press("Tab");
    expect(await focused(page)).toEqual({ part: "handle", nodeId: "root" });
    // the next Tab leaves the structure for the controls
    await page.keyboard.press("Tab");
    expect((await focused(page)).part).not.toBe("handle");
});

test("the arrows, Home and End move over the handles in document order", async ({
    page,
}) => {
    const stage = await openExample(page, "keyboard");
    await part(stage, "handle", "root").focus();
    const steps: [string, string][] = [
        ["ArrowDown", "member"],
        ["ArrowDown", "plans"],
        ["ArrowRight", "pro"],
        ["ArrowDown", "team"],
        ["ArrowLeft", "plans"],
        ["End", "age"],
        ["ArrowUp", "team"],
        ["ArrowLeft", "plans"],
        ["ArrowLeft", "root"],
        ["ArrowDown", "member"],
        ["Home", "root"],
        ["ArrowUp", "root"],
    ];
    for (const [key, nodeId] of steps) {
        await page.keyboard.press(key);
        expect(await focused(page), `${key} → ${nodeId}`).toEqual({
            part: "handle",
            nodeId,
        });
    }
    // the tab stop follows the focus
    await page.keyboard.press("End");
    await expect(part(stage, "handle", "age")).toHaveAttribute("tabindex", "0");
    await expect(part(stage, "handle", "root")).toHaveAttribute(
        "tabindex",
        "-1",
    );
});

test("focus goes to a new rule's handle after an add, to the next sibling after a removal", async ({
    page,
}) => {
    const stage = await openExample(page, "keyboard");
    const header = group(stage, "plans").locator(":scope > div").first();
    await header.getByRole("button", { name: "Rule", exact: true }).focus();
    await page.keyboard.press("Enter");
    const ids = await childIds(stage, "plans");
    expect(ids).toHaveLength(3);
    const added = ids[2] ?? "";
    await expect.poll(() => focusedNode(page)).toBe(added);
    expect((await focused(page)).part).toBe("handle");
    await expect(stage.getByTestId("announcer")).toHaveText(
        "Added rule 3 of 3.",
    );

    await rule(stage, "pro")
        .getByRole("button", { name: "Remove rule" })
        .focus();
    await page.keyboard.press("Enter");
    await expect(rule(stage, "pro")).toHaveCount(0);
    await expect
        .poll(() => focused(page))
        .toEqual({
            part: "handle",
            nodeId: "team",
        });
    await expect(stage.getByTestId("announcer")).toHaveText("Removed.");
});
