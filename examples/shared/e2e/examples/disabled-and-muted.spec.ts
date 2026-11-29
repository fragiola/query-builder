import { expect, test } from "@playwright/test";
import { group, openExample, part, rule } from "../helpers";

// disabled-and-muted: a lock and a mute toggle on every node (`node.set-disabled`,
// `node.set-muted`); a locked group disables its subtree's controls, a muted node is left out of
// the SQL beside the query.

test("locking a group disables its subtree's controls, unlocking enables them", async ({
    page,
}) => {
    const stage = await openExample(page, "disabled-and-muted");
    const plans = group(stage, "plans");
    const header = plans.locator(":scope > div").first();
    const lock = header.getByRole("button", { name: "Lock group" });
    const field = rule(stage, "pro").getByRole("combobox", { name: "Field" });
    await expect(field).toBeEnabled();

    await lock.click();
    await expect(lock).toHaveAttribute("aria-pressed", "true");
    await expect(plans).toHaveAttribute("data-disabled", "");
    await expect(rule(stage, "pro")).toHaveAttribute("data-disabled", "");
    await expect(field).toBeDisabled();
    for (const id of ["pro", "team"]) {
        const row = rule(stage, id);
        await expect(
            row.getByRole("combobox", { name: "Operator" }),
        ).toBeDisabled();
        await expect(
            row.getByRole("combobox", { name: "Value" }),
        ).toBeDisabled();
        // under a locked group, a rule can be neither unlocked nor muted
        await expect(
            row.getByRole("button", { name: "Lock rule" }),
        ).toBeDisabled();
        await expect(
            row.getByRole("button", { name: "Mute rule" }),
        ).toBeDisabled();
    }
    await expect(part(stage, "combinator", "plans")).toBeDisabled();
    await expect(header.getByRole("button", { name: "Rule" })).toBeDisabled();
    // the rest of the query stays editable
    await expect(
        rule(stage, "member").getByRole("switch", { name: "Value" }),
    ).toBeEnabled();

    await lock.click();
    await expect(plans).not.toHaveAttribute("data-disabled");
    await expect(field).toBeEnabled();
});

test("a locked rule refuses edits but can be unlocked", async ({ page }) => {
    const stage = await openExample(page, "disabled-and-muted");
    const age = rule(stage, "age");
    const lock = age.getByRole("button", { name: "Lock rule" });
    await lock.click();
    await expect(age).toHaveAttribute("data-disabled", "");
    await expect(
        age.getByRole("spinbutton", { name: "Value 1" }),
    ).toBeDisabled();
    await expect(
        age.getByRole("button", { name: "Remove rule" }),
    ).toBeDisabled();
    await expect(lock).toBeEnabled();
    await lock.click();
    await expect(
        age.getByRole("spinbutton", { name: "Value 1" }),
    ).toBeEnabled();
});

test("muting a rule or a group leaves it out of the SQL", async ({ page }) => {
    const stage = await openExample(page, "disabled-and-muted");
    const sql = stage.getByTestId("sql");
    await expect(sql).toContainText('"age"');
    await expect(sql).toContainText('"plan"');

    const age = rule(stage, "age");
    await age.getByRole("button", { name: "Mute rule" }).click();
    await expect(age).toHaveAttribute("data-muted", "");
    await expect(sql).not.toContainText('"age"');
    // muted, it stays in the query
    await expect(age).toBeVisible();

    const plans = group(stage, "plans");
    await plans
        .locator(":scope > div")
        .first()
        .getByRole("button", { name: "Mute group" })
        .click();
    await expect(rule(stage, "pro")).toHaveAttribute("data-muted", "");
    await expect(sql).not.toContainText('"plan"');
    await expect(sql).toContainText('"isMember"');

    await age.getByRole("button", { name: "Mute rule" }).click();
    await expect(sql).toContainText('"age"');
});
