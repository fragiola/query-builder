import { expect, test } from "@playwright/test";
import { childIds, group, openExample, part, rule, rules } from "../helpers";

// nested-groups: groups inside groups, each with its own combinator and NOT; the recursion is the
// example's, through the children function.

test("renders the nested group with its own combinator and the paths of its rules", async ({
    page,
}) => {
    const stage = await openExample(page, "nested-groups");
    const plans = group(stage, "plans");
    await expect(plans).toHaveAttribute("role", "group");
    await expect(plans).toHaveAttribute("data-query-builder-path", "/1");
    await expect(rule(stage, "team")).toHaveAttribute(
        "data-query-builder-path",
        "/1/1",
    );
    await expect(part(stage, "combinator", "plans")).toHaveText("OR");
    await expect(part(stage, "combinator", "root")).toHaveText("AND");
});

test("negates a group, adds a group inside one, wraps a rule and ungroups", async ({
    page,
}) => {
    const stage = await openExample(page, "nested-groups");
    const not = part(stage, "not", "plans");
    await not.click();
    await expect(not).toHaveAttribute("aria-pressed", "true");
    await expect(group(stage, "plans")).toHaveAttribute("data-not", "");
    await not.click();
    await expect(group(stage, "plans")).not.toHaveAttribute("data-not");

    const header = group(stage, "plans").locator(":scope > div").first();
    await header.getByRole("button", { name: "Group", exact: true }).click();
    await expect(part(stage, "group")).toHaveCount(3);

    await rule(stage, "age")
        .getByRole("button", { name: "Wrap in a group" })
        .click();
    await expect(part(stage, "group")).toHaveCount(4);
    const wrapper = await rule(stage, "age")
        .locator("xpath=ancestor::*[@data-query-builder-part='group'][1]")
        .getAttribute("data-node-id");
    expect(wrapper).not.toBe("root");
    await group(stage, wrapper ?? "")
        .getByRole("button", { name: "Ungroup" })
        .first()
        .click();
    expect(await childIds(stage, "root")).toEqual(["member", "plans", "age"]);
    await expect(rules(stage)).toHaveCount(4);
});
