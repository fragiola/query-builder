import { expect, test } from "@playwright/test";
import { group, openExample, part } from "../helpers";

// max-levels: `maxLevels: 3`; a group's "Group" button is disabled where `model.can` refuses
// `group.add`, and the reason (`model.check`) is its accessible description.

const header = (stage: Parameters<typeof group>[0], id: string) =>
    group(stage, id).locator(":scope > div").first();

test("at level 3 the add-group button is disabled and says why", async ({
    page,
}) => {
    const stage = await openExample(page, "max-levels");
    const deepest = header(stage, "teams").getByRole("button", {
        name: "Group",
        exact: true,
    });
    await expect(deepest).toBeDisabled();
    await expect(deepest).toHaveAccessibleDescription(
        "Groups go at most 3 levels deep.",
    );
    await expect(
        header(stage, "teams").getByText("Groups go at most 3 levels deep."),
    ).toBeVisible();

    // above the limit, the button adds a group and has no reason
    const level2 = header(stage, "plans").getByRole("button", {
        name: "Group",
        exact: true,
    });
    await expect(level2).toBeEnabled();
    await expect(level2).not.toHaveAttribute("aria-describedby");
});

test("a group added at level 3 is offered no group of its own", async ({
    page,
}) => {
    const stage = await openExample(page, "max-levels");
    await expect(part(stage, "group")).toHaveCount(3);
    await header(stage, "plans")
        .getByRole("button", { name: "Group", exact: true })
        .click();
    await expect(part(stage, "group")).toHaveCount(4);
    const added = await part(stage, "rules", "plans")
        .locator(':scope > [data-query-builder-part="item"]')
        .last()
        .getAttribute("data-node-id");
    const button = header(stage, added ?? "").getByRole("button", {
        name: "Group",
        exact: true,
    });
    await expect(button).toBeDisabled();
    await expect(button).toHaveAccessibleDescription(/3 levels/);
});
