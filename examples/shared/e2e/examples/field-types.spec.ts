import { expect, test } from "@playwright/test";
import { choose, openExample, rule, rules } from "../helpers";

// field-types: a field of each datatype; the operators and the value control follow the field's
// datatype (`state.editor`).

test("renders the value control each datatype calls for", async ({ page }) => {
    const stage = await openExample(page, "field-types");
    await expect(rules(stage)).toHaveCount(6);
    await expect(
        rule(stage, "name").getByRole("textbox", { name: "Value" }),
    ).toHaveValue("an");
    await expect(
        rule(stage, "age").getByRole("spinbutton", { name: "Value" }),
    ).toHaveValue("18");
    await expect(
        rule(stage, "joined").getByLabel("Value", { exact: true }),
    ).toHaveAttribute("type", "date");
    await expect(
        rule(stage, "member").getByRole("switch", { name: "Value" }),
    ).toBeChecked();
    await expect(
        rule(stage, "plan").getByRole("combobox", { name: "Value" }),
    ).toHaveText("Pro");
    // a select with option groups: the group's heading and its options
    const country = rule(stage, "country").getByRole("combobox", {
        name: "Value",
    });
    await expect(country).toHaveText("Brazil");
    await choose(page, country, "Portugal");
    await expect(country).toHaveText("Portugal");
});

test("changing the field changes the value control and the operators", async ({
    page,
}) => {
    const stage = await openExample(page, "field-types");
    const name = rule(stage, "name");
    const field = name.getByRole("combobox", { name: "Field" });
    const operator = name.getByRole("combobox", { name: "Operator" });
    await expect(name.getByTestId("datatype")).toHaveText("Text");

    // a text field's operators
    await operator.click();
    await expect(page.getByRole("option", { name: "contains" })).toBeVisible();
    await expect(
        page.getByRole("option", { name: "greater than" }),
    ).toHaveCount(0);
    await page.keyboard.press("Escape");

    await choose(page, field, "Member");
    await expect(name.getByTestId("datatype")).toHaveText("Boolean");
    await expect(name.getByRole("switch", { name: "Value" })).toBeVisible();
    await name.getByRole("switch", { name: "Value" }).click();
    await expect(name.getByRole("switch", { name: "Value" })).toBeChecked();

    await choose(page, field, "Plan");
    await expect(name.getByRole("switch")).toHaveCount(0);
    // a select starts on its first option
    await expect(name.getByRole("combobox", { name: "Value" })).toHaveText(
        "Free",
    );

    await choose(page, field, "Age");
    await expect(name.getByRole("spinbutton", { name: "Value" })).toHaveValue(
        "0",
    );
    // a number field's operators
    await operator.click();
    await expect(
        page.getByRole("option", { name: "greater than" }),
    ).toBeVisible();
    await expect(page.getByRole("option", { name: "contains" })).toHaveCount(0);
    await page.keyboard.press("Escape");
});

test("a null check hides the value control", async ({ page }) => {
    const stage = await openExample(page, "field-types");
    const age = rule(stage, "age");
    await choose(
        page,
        age.getByRole("combobox", { name: "Operator" }),
        "is empty",
    );
    await expect(age.getByRole("spinbutton")).toHaveCount(0);
    await expect(age.getByLabel("Value", { exact: true })).toHaveCount(0);
    await choose(page, age.getByRole("combobox", { name: "Operator" }), "is");
    await expect(age.getByRole("spinbutton", { name: "Value" })).toBeVisible();
});
