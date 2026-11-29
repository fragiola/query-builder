import { expect, test } from "@playwright/test";
import {
    childIds,
    drag,
    focused,
    group,
    openExample,
    part,
    pointIn,
    rule,
    settled,
} from "../helpers";

// drag-and-drop: `dragAndDrop()` on the root; a rule moves by its handle with the pointer (below
// another rule) or the keyboard (Space, the arrows, Enter; Escape cancels); the drop indicator
// shows where it lands and the live region says so.

test("drags a rule below another with the pointer", async ({ page }) => {
    const stage = await openExample(page, "drag-and-drop");
    expect(await childIds(stage, "root")).toEqual(["member", "plans", "age"]);
    await group(stage, "root").scrollIntoViewIfNeeded();
    const from = await pointIn(part(stage, "handle", "member"));
    const to = await pointIn(rule(stage, "age"), 0.5, 0.85);

    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + 6, from.y + 6, { steps: 4 });
    await page.mouse.move(to.x, to.y, { steps: 10 });
    await expect(rule(stage, "member")).toHaveAttribute("data-dragging", "");
    await expect(part(stage, "drop-indicator", "age")).toHaveAttribute(
        "data-position",
        "after",
    );
    await expect(part(stage, "drop-indicator")).toHaveCount(1);
    await page.mouse.up();

    await expect
        .poll(() => childIds(stage, "root"))
        .toEqual(["plans", "age", "member"]);
    await expect(part(stage, "drop-indicator")).toHaveCount(0);
    await expect(rule(stage, "member")).not.toHaveAttribute("data-dragging");
});

test("drags a rule into the nested group with the pointer helper", async ({
    page,
}) => {
    const stage = await openExample(page, "drag-and-drop");
    // the mouse reaches only what is on screen
    await group(stage, "root").scrollIntoViewIfNeeded();
    await drag(
        page,
        await pointIn(part(stage, "handle", "age")),
        await pointIn(rule(stage, "pro"), 0.5, 0.2),
    );
    await expect
        .poll(() => childIds(stage, "plans"))
        .toEqual(["age", "pro", "team"]);
    expect(await childIds(stage, "root")).toEqual(["member", "plans"]);
});

test("moves a rule into the nested group from the keyboard", async ({
    page,
}) => {
    const stage = await openExample(page, "drag-and-drop");
    const announcer = stage.getByTestId("announcer");
    await part(stage, "handle", "age").focus();
    await page.keyboard.press(" ");
    await expect(rule(stage, "age")).toHaveAttribute("data-dragging", "");
    await page.keyboard.press("ArrowUp");
    await expect(part(stage, "rules", "plans")).toHaveAttribute(
        "data-drop-target",
        "",
    );
    await expect(part(stage, "drop-indicator", "plans")).toHaveAttribute(
        "data-position",
        "inside",
    );
    await expect(announcer).toHaveText("Position 3 in group 2 of 3.");
    await page.keyboard.press("Enter");

    expect(await childIds(stage, "plans")).toEqual(["pro", "team", "age"]);
    expect(await childIds(stage, "root")).toEqual(["member", "plans"]);
    await expect(announcer).toHaveText(/^Moved to rule 3 of 3/);
    // the moved rule keeps the focus in its new place
    await expect
        .poll(() => focused(page))
        .toEqual({ part: "handle", nodeId: "age" });
});

test("Escape cancels a keyboard move: nothing moves", async ({ page }) => {
    const stage = await openExample(page, "drag-and-drop");
    await part(stage, "handle", "member").focus();
    await page.keyboard.press(" ");
    await page.keyboard.press("ArrowDown");
    await expect(part(stage, "drop-indicator")).toHaveCount(1);
    await page.keyboard.press("Escape");
    await settled(page.mainFrame());
    expect(await childIds(stage, "root")).toEqual(["member", "plans", "age"]);
    await expect(rule(stage, "member")).not.toHaveAttribute("data-dragging");
    await expect(part(stage, "drop-indicator")).toHaveCount(0);
    await expect(stage.getByTestId("announcer")).toHaveText("Move cancelled.");
});
