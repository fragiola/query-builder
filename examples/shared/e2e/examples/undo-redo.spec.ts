import { expect, test } from "@playwright/test";
import { group, openExample, rule, rules } from "../helpers";

// undo-redo: an undo history over the command bus; each commit is a step, the keystrokes typed in
// one value are one step, with buttons and the keyboard shortcuts.

test("undoes and redoes an added rule with the buttons", async ({ page }) => {
    const stage = await openExample(page, "undo-redo");
    const undo = stage.getByRole("button", { name: "Undo" });
    const redo = stage.getByRole("button", { name: "Redo" });
    await expect(undo).toBeDisabled();
    await expect(redo).toBeDisabled();

    await group(stage, "root")
        .getByRole("button", { name: "Rule", exact: true })
        .click();
    await expect(rules(stage)).toHaveCount(3);
    await expect(stage.getByTestId("steps")).toContainText("Add a rule");
    await expect(undo).toBeEnabled();

    await undo.click();
    await expect(rules(stage)).toHaveCount(2);
    await expect(undo).toBeDisabled();
    await expect(redo).toBeEnabled();

    await redo.click();
    await expect(rules(stage)).toHaveCount(3);
    await expect(redo).toBeDisabled();
});

test("undoes a typed value in one step, from the keyboard", async ({
    page,
}) => {
    const stage = await openExample(page, "undo-redo");
    const value = rule(stage, "first-name").getByRole("textbox", {
        name: "Value",
    });
    await value.click();
    await value.press("End");
    await value.pressSequentially("a Lovelace", { delay: 10 });
    await expect(value).toHaveValue("Ada Lovelace");

    await page.keyboard.press("ControlOrMeta+z");
    await expect(value).toHaveValue("Ad");
    // the focus is back in the same control, in the new model
    await expect(value).toBeFocused();
    await expect(stage.getByRole("button", { name: "Undo" })).toBeDisabled();

    await page.keyboard.press("ControlOrMeta+Shift+z");
    await expect(value).toHaveValue("Ada Lovelace");

    // a new edit after an undo starts a new step and clears the redo
    await page.keyboard.press("ControlOrMeta+z");
    await rule(stage, "age")
        .getByRole("button", { name: "Remove rule" })
        .click();
    await expect(rules(stage)).toHaveCount(1);
    await expect(stage.getByRole("button", { name: "Redo" })).toBeDisabled();
    // the removed rule's button took the focus with it: the shortcut works from inside the example
    await value.focus();
    await page.keyboard.press("ControlOrMeta+z");
    await expect(rules(stage)).toHaveCount(2);
    await expect(value).toHaveValue("Ad");
});
