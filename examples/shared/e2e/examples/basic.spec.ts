import { expect, test } from "@playwright/test";
import { choose, openExample, part, rule, rules } from "../helpers";

// basic: two rules joined by AND; the field, operator and value controls are the app's, wired by
// the part hooks.

test("edits a rule's field, operator and value through the controls", async ({
    page,
}) => {
    const stage = await openExample(page, "basic");
    await expect(rules(stage)).toHaveCount(2);
    const age = rule(stage, "age");
    await choose(
        page,
        age.getByRole("combobox", { name: "Operator" }),
        "greater than",
    );
    const value = age
        .getByRole("textbox", { name: "Value" })
        .or(age.getByRole("spinbutton", { name: "Value" }));
    await value.fill("21");
    await expect(value).toHaveValue("21");
    await choose(page, age.getByRole("combobox", { name: "Field" }), "Member");
    // a new field resets the operator and the value to its defaults: a boolean's switch
    await expect(age.getByRole("switch", { name: "Value" })).toBeVisible();
});

test("adds and removes rules, and switches the combinator", async ({
    page,
}) => {
    const stage = await openExample(page, "basic");
    await stage.getByRole("button", { name: "Add rule" }).click();
    await expect(rules(stage)).toHaveCount(3);
    await rule(stage, "first-name")
        .getByRole("button", { name: "Remove rule" })
        .click();
    await expect(rules(stage)).toHaveCount(2);
    const combinator = part(stage, "combinator").first();
    await expect(combinator).toHaveText("AND");
    await combinator.click();
    await expect(combinator).toHaveText("OR");
});

test("keeps the focus in a value while typing a long value", async ({
    page,
}) => {
    const stage = await openExample(page, "basic");
    const value = rule(stage, "first-name").getByRole("textbox", {
        name: "Value",
    });
    await value.fill("");
    await value.pressSequentially("a long value typed one key at a time", {
        delay: 5,
    });
    await expect(value).toBeFocused();
    await expect(value).toHaveValue("a long value typed one key at a time");
});
