// From Calendar (fragiola/calendar, examples/shared/e2e/themes.spec.ts), same author and licence.
import { expect, type Page, test } from "@playwright/test";
import { openExample, part, THEMES } from "./helpers";

// The example themes (examples/shared/src/themes) are values every framework's examples read, so
// their checks run against each framework's embed: checked on computed styles (verify by
// compiling, not by reading class names).
//
// The themes change shape, not only colour: the space between rules, a group's inset and radius,
// the font, and the query builder's own shapes (the branch lines' style, the combinator's case).
// That is what shows a reader the package is headless: every look is the app's.

type ThemeName = (typeof THEMES)[number]["name"];

/** The shapes of the nested-groups example: its root group, a nested group's list, a branch. */
async function shapes(page: Page) {
    const root = part(page, "group").first();
    const nested = part(page, "rules").nth(1);
    const item = nested.locator('[data-query-builder-part="item"]').first();
    const combinator = part(page, "combinator").first();
    return {
        radius: await root.evaluate(
            (el) => getComputedStyle(el).borderTopLeftRadius,
        ),
        font: await root.evaluate((el) => getComputedStyle(el).fontFamily),
        gap: await nested.evaluate((el) => getComputedStyle(el).rowGap),
        indent: await nested.evaluate(
            (el) => getComputedStyle(el).paddingInlineStart,
        ),
        branch: await item.evaluate(
            (el) => getComputedStyle(el, "::before").borderInlineStartStyle,
        ),
        header: await combinator.evaluate(
            (el) => getComputedStyle(el).textTransform,
        ),
    };
}

async function look(page: Page, theme: ThemeName) {
    await openExample(page, "nested-groups", { theme });
    return shapes(page);
}

for (const theme of THEMES) {
    test(`${theme.name} loads, and its scheme reaches the page`, async ({
        page,
    }) => {
        await openExample(page, "basic", { theme: theme.name });
        await expect(page.locator("html")).toHaveAttribute(
            "data-theme",
            theme.scheme,
        );
        expect(
            await part(page, "root")
                .first()
                .evaluate((el) => getComputedStyle(el).colorScheme),
        ).toBe(theme.scheme);
    });
}

test("light and dark paint different groups with the same shapes", async ({
    page,
}) => {
    const paint = async (theme: "light" | "dark") => {
        await openExample(page, "nested-groups", { theme });
        return {
            color: await part(page, "group")
                .first()
                .evaluate((el) => getComputedStyle(el).backgroundColor),
            shapes: await shapes(page),
        };
    };
    const light = await paint("light");
    const dark = await paint("dark");
    expect(light.color).not.toBe(dark.color);
    expect(dark.shapes).toEqual(light.shapes);
});

test("ide: square groups, solid branches, uppercase combinators", async ({
    page,
}) => {
    const s = await look(page, "ide");
    expect(s.radius).toBe("0px");
    expect(s.branch).toBe("solid");
    expect(s.header).toBe("uppercase");
});

test("paper: rounded groups, dotted branches, a serif face", async ({
    page,
}) => {
    const s = await look(page, "paper");
    expect(Number.parseFloat(s.radius)).toBeGreaterThan(12);
    expect(s.branch).toBe("dotted");
    expect(s.font).toMatch(/serif|Georgia|Palatino/i);
});

test("terminal: monospace, square groups, dashed branches", async ({
    page,
}) => {
    const s = await look(page, "terminal");
    expect(s.radius).toBe("0px");
    expect(s.branch).toBe("dashed");
    expect(s.font).toMatch(/mono|Menlo|Consolas/i);
});

test("ide, paper and terminal differ from light in shape, not only colour", async ({
    page,
}) => {
    const light = await look(page, "light");
    expect(light.branch).toBe("solid");
    for (const theme of ["ide", "paper", "terminal"] as const) {
        const s = await look(page, theme);
        expect(s.gap, theme).not.toBe(light.gap);
        expect(s.indent, theme).not.toBe(light.indent);
        expect(s.radius, theme).not.toBe(light.radius);
        expect(s.font, theme).not.toBe(light.font);
    }
});
