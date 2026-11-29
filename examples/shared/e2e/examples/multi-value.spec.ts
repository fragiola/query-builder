import { expect, test } from "@playwright/test";
import { choose, openExample, rule } from "../helpers";

// multi-value: between takes two bounds, in a list; the value is an array (the example prints each
// rule's value as the document holds it).

test("edits a between's bounds as an array", async ({ page }) => {
    const stage = await openExample(page, "multi-value");
    const values = stage.getByTestId("values");
    await expect(values).toContainText("age between [18,65]");
    const age = rule(stage, "age");
    await expect(age.getByRole("spinbutton", { name: "From" })).toHaveValue(
        "18",
    );
    await age.getByRole("spinbutton", { name: "To" }).fill("40");
    await age.getByRole("spinbutton", { name: "From" }).fill("21");
    await expect(values).toContainText("age between [21,40]");
});

test("switching from is to between gives two inputs", async ({ page }) => {
    const stage = await openExample(page, "multi-value");
    const joined = rule(stage, "joined");
    await expect(joined.getByLabel("Value", { exact: true })).toBeVisible();
    await choose(
        page,
        joined.getByRole("combobox", { name: "Operator" }),
        "is between",
    );
    await expect(joined.getByLabel("Value", { exact: true })).toHaveCount(0);
    // the one value does not fit two bounds: the rule takes the operator's default
    await expect(stage.getByTestId("values")).toContainText(
        'joined between ["",""]',
    );
    await joined.getByLabel("From", { exact: true }).fill("2024-06-01");
    await joined.getByLabel("To", { exact: true }).fill("2024-12-31");
    await expect(stage.getByTestId("values")).toContainText(
        'joined between ["2024-06-01","2024-12-31"]',
    );
});

test("in picks several options of a select", async ({ page }) => {
    const stage = await openExample(page, "multi-value");
    const values = stage.getByTestId("values");
    const plan = rule(stage, "plan");
    const list = plan.getByRole("group", { name: "Values" });
    await expect(list.getByRole("checkbox", { name: "Pro" })).toBeChecked();
    await expect(
        list.getByRole("checkbox", { name: "Free" }),
    ).not.toBeChecked();
    await list.getByRole("checkbox", { name: "Free" }).click();
    await list.getByRole("checkbox", { name: "Pro" }).click();
    await expect(values).toContainText('plan in ["team","free"]');
});

test("in on a text field adds and removes words", async ({ page }) => {
    const stage = await openExample(page, "multi-value");
    const values = stage.getByTestId("values");
    const name = rule(stage, "name");
    await name.getByRole("button", { name: "Remove Test" }).click();
    await expect(values).toContainText('firstName notIn ["Admin"]');
    await name.getByRole("textbox", { name: "New value" }).fill("Root");
    await name.getByRole("textbox", { name: "New value" }).press("Enter");
    await name.getByRole("textbox", { name: "New value" }).fill("Guest");
    await name.getByRole("button", { name: "Add value" }).click();
    await expect(values).toContainText(
        'firstName notIn ["Admin","Root","Guest"]',
    );
    await expect(name.getByRole("listitem")).toHaveCount(3);

    // from a list back to one value, and to a list again: the value takes each shape
    await choose(page, name.getByRole("combobox", { name: "Operator" }), "is");
    await expect(name.getByRole("textbox", { name: "Value" })).toBeVisible();
    await choose(
        page,
        name.getByRole("combobox", { name: "Operator" }),
        "is one of",
    );
    await expect(values).toContainText("firstName in []");
});
