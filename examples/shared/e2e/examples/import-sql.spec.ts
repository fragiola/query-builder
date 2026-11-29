import { expect, test } from "@playwright/test";
import { openExample, part, rules } from "../helpers";

// import-sql: a SQL WHERE clause parsed into a document and loaded as a new model; what cannot be
// read is an issue with its position, and the query on screen stays.

test("loads a clause as rules and a nested group", async ({ page }) => {
    const stage = await openExample(page, "import-sql");
    await expect(rules(stage)).toHaveCount(2);
    await stage
        .getByRole("textbox", { name: "SQL WHERE clause" })
        .fill("age > 30 AND (plan = 'pro' OR plan = 'team')");
    await stage.getByRole("button", { name: "Load" }).click();

    await expect(rules(stage)).toHaveCount(3);
    const groups = part(stage, "group");
    await expect(groups).toHaveCount(2);
    const nested = stage.getByRole("group", { name: "Group at level 2" });
    await expect(
        nested.locator('[data-query-builder-part="rule"]'),
    ).toHaveCount(2);
    await expect(
        nested.locator('[data-query-builder-part="combinator"]'),
    ).toHaveText("OR");
    await expect(
        rules(stage).first().getByRole("spinbutton", { name: "Value" }),
    ).toHaveValue("30");
    await expect(stage.getByRole("status")).toHaveText("Loaded 3 rules.");
    await expect(stage.getByRole("alert")).toHaveCount(0);
});

test("shows an issue with its position and keeps the query", async ({
    page,
}) => {
    const stage = await openExample(page, "import-sql");
    const clause = stage.getByRole("textbox", { name: "SQL WHERE clause" });
    await clause.fill("age >> 3");
    await stage.getByRole("button", { name: "Load" }).click();
    const alert = stage.getByRole("alert");
    await expect(alert).toContainText("expected a value");
    await expect(alert).toContainText("at character 6");
    await expect(rules(stage)).toHaveCount(2);

    await clause.fill("salary > 3");
    await stage.getByRole("button", { name: "Load" }).click();
    await expect(alert).toContainText('no field "salary"');
    await expect(rules(stage)).toHaveCount(2);

    // a good clause clears the issues
    await clause.fill("plan = 'team'");
    await stage.getByRole("button", { name: "Load" }).click();
    await expect(rules(stage)).toHaveCount(1);
    await expect(stage.getByRole("alert")).toHaveCount(0);
});
