import { expect, type Locator, type Page, test } from "@playwright/test";
import {
    axeViolations,
    EXAMPLES,
    focused,
    openExample,
    part,
    settled,
    THEMES,
} from "./helpers";

// The empty state (Epic #26): in every example, removing every rule of the root shows the app's
// empty state (`data-query-builder-part="empty"`, beside the root's list), axe clean; adding a
// rule from it hides it and puts the focus in the new rule (its handle where the example renders
// handles, D8). The empty-query example starts empty, axe clean in the five themes, and an empty
// `or` group added from it shows that group's own empty state.

type Scope = Locator | Page;

/** The root group's id. */
const rootId = async (stage: Scope) =>
    (await part(stage, "group")
        .and(stage.locator('[data-query-builder-path="/"]'))
        .first()
        .getAttribute("data-node-id")) ?? "";

/** The root's children, removed one by one with each child's own remove button. */
async function removeEverything(stage: Scope, root: string) {
    const items = part(stage, "rules", root).locator(
        ':scope > [data-query-builder-part="item"]',
    );
    for (let count = await items.count(); count > 0; count--) {
        await items
            .last()
            .getByRole("button", { name: /^Remove (rule|group)$/ })
            .first()
            .click();
        await expect(items).toHaveCount(count - 1);
    }
}

for (const example of EXAMPLES) {
    test(`${example.slug}: removing every rule shows the empty state, and adding from it focuses the new rule`, async ({
        page,
    }) => {
        const stage = await openExample(page, example.slug);
        const root = await rootId(stage);
        await removeEverything(stage, root);
        const empty = part(stage, "empty", root);
        await expect(empty).toBeVisible();
        // beside the list, never in it
        await expect(
            part(stage, "rules", root).locator(
                '[data-query-builder-part="empty"]',
            ),
        ).toHaveCount(0);
        expect(await axeViolations(page)).toEqual([]);
        await empty.getByRole("button", { name: "Add rule" }).click();
        await expect(empty).toHaveCount(0);
        const added = part(stage, "rule").first();
        await expect(added).toBeVisible();
        await settled(page);
        const id = await added.getAttribute("data-node-id");
        const focus = await focused(page);
        // the new rule's handle where there is one, else a control of the new rule
        expect(focus.nodeId).toBe(id);
        if ((await part(added, "handle").count()) > 0) {
            expect(focus.part).toBe("handle");
        }
    });
}

for (const theme of THEMES) {
    test(`empty-query starts empty, axe clean in ${theme.name}`, async ({
        page,
    }) => {
        const stage = await openExample(page, "empty-query", {
            theme: theme.name,
        });
        await expect(part(stage, "empty").first()).toBeVisible();
        await expect(part(stage, "rule")).toHaveCount(0);
        expect(await axeViolations(page)).toEqual([]);
    });
}

test("empty-query writes the match-all, and an empty or group added from it shows its own empty state", async ({
    page,
}) => {
    const stage = await openExample(page, "empty-query");
    const root = await rootId(stage);
    await expect(stage.getByTestId("sql")).toHaveText("1 = 1");
    await expect(stage.getByTestId("mongodb")).toHaveText("{}");
    await expect(stage.getByTestId("jsonlogic")).toHaveText("true");
    await expect(stage.getByTestId("cel")).toHaveText("true");
    // switch the root to OR, then add a group: an empty `or` is no condition, never "match nothing"
    await part(stage, "combinator", root).click();
    await expect(part(stage, "combinator", root)).toHaveText("OR");
    await part(stage, "empty", root)
        .getByRole("button", { name: "Add group" })
        .click();
    await expect(part(stage, "empty", root)).toHaveCount(0);
    const nested = part(stage, "group").and(
        stage.locator('[data-query-builder-path="/0"]'),
    );
    await expect(nested).toBeVisible();
    const nestedId = (await nested.getAttribute("data-node-id")) ?? "";
    await expect(part(stage, "empty", nestedId)).toBeVisible();
    await expect(stage.getByTestId("sql")).toHaveText("1 = 1");
    // a rule in it, from its own empty state
    await part(stage, "empty", nestedId)
        .getByRole("button", { name: "Add rule" })
        .click();
    await expect(part(stage, "empty", nestedId)).toHaveCount(0);
    await expect(part(stage, "rule")).toHaveCount(1);
    await expect(stage.getByTestId("sql")).not.toHaveText("1 = 1");
});
