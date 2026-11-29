import { expect, test } from "@playwright/test";
import { openExample, rule, rules } from "../helpers";

// controlled-and-persistence: the app's model, saved on every commit and restored on the next
// visit, shown as JSON; Reset forgets it and loads the default.

const SLUG = "controlled-and-persistence";

test("shows the document as JSON while typing", async ({ page }) => {
    const stage = await openExample(page, SLUG);
    const json = stage.getByTestId("json");
    await expect(json).toContainText('"value": "Ad"');
    const value = rule(stage, "first-name").getByRole("textbox", {
        name: "Value",
    });
    await value.fill("");
    await value.pressSequentially("Ada", { delay: 10 });
    await expect(json).toContainText('"value": "Ada"');
    await expect(value).toBeFocused();
});

test("restores the query after a reload, and Reset brings back the default", async ({
    page,
}) => {
    const stage = await openExample(page, SLUG);
    const value = () =>
        rule(stage, "first-name").getByRole("textbox", { name: "Value" });
    await value().fill("Grace");
    await stage.getByRole("button", { name: "Rule", exact: true }).click();
    await expect(rules(stage)).toHaveCount(3);

    await page.reload();
    await expect(value()).toHaveValue("Grace");
    await expect(rules(stage)).toHaveCount(3);
    await expect(stage.getByTestId("json")).toContainText('"value": "Grace"');

    await stage.getByRole("button", { name: "Reset" }).click();
    await expect(value()).toHaveValue("Ad");
    await expect(rules(stage)).toHaveCount(2);
    await expect(stage.getByTestId("json")).toContainText('"value": "Ad"');

    // the reset forgot the saved query: a reload keeps the default
    await page.reload();
    await expect(value()).toHaveValue("Ad");
    await expect(rules(stage)).toHaveCount(2);
});
