import { expect, test } from "@playwright/test";
import { choose, openExample, rule } from "../helpers";

// compare-fields: a rule compares its field with a value or with another field; the SQL the
// example writes shows a column for a field and a literal for a value.

test("compares a field with another field, then with a value", async ({
    page,
}) => {
    const stage = await openExample(page, "compare-fields");
    const sql = stage.getByTestId("sql");
    await expect(sql).toContainText('"price" < "listPrice"');

    const big = rule(stage, "big");
    const source = big.getByRole("radiogroup", { name: "Compare with" });
    await expect(source.getByRole("radio", { name: "Value" })).toBeChecked();
    await expect(sql).toContainText('"cost" > 100');

    await source.getByRole("radio", { name: "Field" }).click();
    await expect(source.getByRole("radio", { name: "Field" })).toBeChecked();
    const compared = big.getByRole("combobox", { name: "Compared field" });
    await expect(big.getByRole("spinbutton", { name: "Value" })).toHaveCount(0);
    // the first comparable field, then another one
    await expect(compared).toHaveText("Price");
    await expect(sql).toContainText('"cost" > "price"');
    await compared.click();
    await expect(page.getByRole("option")).toHaveText(["Price", "List price"]);
    await page.getByRole("option", { name: "List price" }).click();
    await expect(sql).toContainText('"cost" > "listPrice"');

    // back to a value: the datatype's input again
    await source.getByRole("radio", { name: "Value" }).click();
    await expect(big.getByRole("spinbutton", { name: "Value" })).toBeVisible();
    await expect(compared).toHaveCount(0);
});

test("offers the source control only for fields that allow both", async ({
    page,
}) => {
    const stage = await openExample(page, "compare-fields");
    const paid = rule(stage, "paid");
    await expect(paid.getByRole("radiogroup")).toHaveCount(0);
    await choose(
        page,
        paid.getByRole("combobox", { name: "Field" }),
        "Shipped on",
    );
    const source = paid.getByRole("radiogroup", { name: "Compare with" });
    await expect(source).toBeVisible();
    await source.getByRole("radio", { name: "Field" }).click();
    // a date field compares with the other dates by default
    await expect(
        paid.getByRole("combobox", { name: "Compared field" }),
    ).toHaveText("Ordered on");
    await expect(stage.getByTestId("sql")).toContainText(
        '"shipped" = "ordered"',
    );
});
