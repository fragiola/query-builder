import { expect, test } from "@playwright/test";
import { openExample, part, rule, rules } from "../helpers";

// validation: field validators and a query validator return reasons as data; an invalid rule is
// marked data-invalid and shows them, and the query's status follows every commit.

test("shows an invalid rule's reasons and clears them once it is fixed", async ({
    page,
}) => {
    const stage = await openExample(page, "validation");
    const status = stage.getByTestId("status");
    const age = rule(stage, "age");
    await expect(age).toHaveAttribute("data-invalid", "");
    await expect(age.getByTestId("reasons")).toHaveText(
        "Age must be a whole number from 0 to 130.",
    );
    await expect(status).toHaveText("Invalid query: 1 problem");

    const value = age.getByRole("spinbutton", { name: "Value" });
    await expect(value).toHaveAttribute("aria-invalid", "true");
    await value.fill("30");
    await expect(age).not.toHaveAttribute("data-invalid");
    await expect(value).toHaveAttribute("aria-invalid", "false");
    await expect(age.getByTestId("reasons")).toHaveText("");
    await expect(status).toHaveText("Valid query");
});

test("clearing a value marks the rule invalid, typing one fixes it", async ({
    page,
}) => {
    const stage = await openExample(page, "validation");
    const status = stage.getByTestId("status");
    await rule(stage, "age")
        .getByRole("spinbutton", { name: "Value" })
        .fill("");
    await expect(rule(stage, "age").getByTestId("reasons")).toHaveText(
        "Enter a value.",
    );
    await rule(stage, "age")
        .getByRole("spinbutton", { name: "Value" })
        .fill("40");

    const name = rule(stage, "first-name");
    const value = name.getByRole("textbox", { name: "Value" });
    await expect(status).toHaveText("Valid query");
    await value.fill("");
    await expect(name).toHaveAttribute("data-invalid", "");
    await expect(name.getByTestId("reasons")).toHaveText("Enter a value.");
    await expect(value).toHaveAccessibleDescription("Enter a value.");
    await expect(status).toHaveText("Invalid query: 1 problem");

    await value.fill("Ada");
    await expect(name).not.toHaveAttribute("data-invalid");
    await expect(name.getByTestId("reasons")).toHaveText("");
    await expect(status).toHaveText("Valid query");
});

test("the query validator reports an empty group", async ({ page }) => {
    const stage = await openExample(page, "validation");
    for (const id of ["first-name", "age"]) {
        await rule(stage, id)
            .getByRole("button", { name: "Remove rule" })
            .click();
    }
    await expect(rules(stage)).toHaveCount(0);
    await expect(stage.getByTestId("group-reasons")).toHaveText(
        "Add at least one rule.",
    );
    await expect(stage.getByTestId("status")).toHaveText(
        "Invalid query: 1 problem",
    );
    // the empty state's own "Add rule" (beside the header's, while the root is empty)
    await part(stage, "empty")
        .getByRole("button", { name: "Add rule" })
        .click();
    await expect(stage.getByTestId("group-reasons")).toHaveText("");
});
