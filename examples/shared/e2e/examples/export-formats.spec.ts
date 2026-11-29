import { expect, test } from "@playwright/test";
import { openExample, part, rule } from "../helpers";

// export-formats: the same query as a MongoDB filter, a JsonLogic rule and a CEL expression, each
// written again on every commit.

test("shows the query in the three formats", async ({ page }) => {
    const stage = await openExample(page, "export-formats");
    await expect(stage.getByTestId("mongodb")).toContainText('"$and"');
    await expect(stage.getByTestId("mongodb")).toContainText('"$eq": "pro"');
    await expect(stage.getByTestId("jsonlogic")).toContainText('"var": "plan"');
    await expect(stage.getByTestId("cel")).toContainText('plan == "pro"');
    await expect(stage.getByRole("region", { name: "CEL" })).toBeVisible();
});

test("updates every output on an edit", async ({ page }) => {
    const stage = await openExample(page, "export-formats");
    const mongo = stage.getByTestId("mongodb");
    const logic = stage.getByTestId("jsonlogic");
    const cel = stage.getByTestId("cel");

    const low = rule(stage, "age").getByRole("spinbutton", { name: "Value 1" });
    await low.fill("21");
    await expect(mongo).toContainText("21");
    await expect(mongo).not.toContainText("18");
    await expect(logic).toContainText("21");
    await expect(logic).not.toContainText("18");
    await expect(cel).toContainText("21");
    await expect(cel).not.toContainText("18");

    await part(stage, "combinator", "root").click();
    await expect(mongo).toContainText(/^\{\s*"\$or"/);
    await expect(logic).toContainText(/^\{\s*"or"/);
    await expect(cel).toContainText("isMember == true ||");
});
