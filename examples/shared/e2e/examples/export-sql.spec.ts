import { expect, test } from "@playwright/test";
import { choose, group, openExample, part, rules } from "../helpers";

// export-sql: the query as a parameterized SQL WHERE clause, written again on every commit; the
// placeholders follow the dialect, the values go to the parameters, and inlining is an opt-in.

test("spells the placeholders and the identifiers in the dialect's style", async ({
    page,
}) => {
    const stage = await openExample(page, "export-sql");
    const sql = stage.getByTestId("sql");
    const dialect = stage.getByRole("combobox", { name: "Dialect" });
    await expect(sql).toContainText('"plan" = $2');
    await expect(sql).toContainText("$5");

    await choose(page, dialect, "MySQL");
    await expect(sql).toContainText("`plan` = ?");
    await expect(sql).not.toContainText("$1");

    await choose(page, dialect, "SQLite");
    await expect(sql).toContainText('"plan" = ?');

    await choose(page, dialect, "SQL Server");
    await expect(sql).toContainText("[plan] = @p2");
    await expect(stage.getByTestId("params")).toHaveText(
        '[true,"pro","team",18,65]',
    );
});

test("puts a typed value in the parameters, and in the SQL only when inlined", async ({
    page,
}) => {
    const stage = await openExample(page, "export-sql");
    const sql = stage.getByTestId("sql");
    const params = stage.getByTestId("params");
    await group(stage, "root")
        .getByRole("button", { name: "Rule", exact: true })
        .first()
        .click();
    await expect(rules(stage)).toHaveCount(5);
    const added = rules(stage).last();
    await added.getByRole("textbox", { name: "Value" }).fill("O'Brien");
    await expect(params).toContainText(`"O'Brien"`);
    await expect(sql).not.toContainText("O'Brien");
    await expect(sql).toContainText('"firstName" = $6');

    await stage.getByRole("switch", { name: "Inline values" }).click();
    await expect(sql).toContainText(`"firstName" = 'O''Brien'`);
    await expect(sql).toContainText(`"plan" = 'pro'`);
    await expect(params).toHaveText("[]");
});

test("writes the SQL again on every edit", async ({ page }) => {
    const stage = await openExample(page, "export-sql");
    const sql = stage.getByTestId("sql");
    await expect(sql).toContainText(" AND ");
    await part(stage, "combinator", "root").click();
    await expect(sql).toContainText('"isMember" = $1 OR');
});
