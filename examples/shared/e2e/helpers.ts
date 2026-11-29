// From Calendar (fragiola/calendar, examples/shared/e2e/helpers.ts), same author and licence.
import AxeBuilder from "@axe-core/playwright";
import {
    expect,
    type Frame,
    type FrameLocator,
    type Locator,
    type Page,
    test,
} from "@playwright/test";
import { examplesApp, listExampleSlugs } from "../scripts/examples-lib.ts";
import { THEMES, type ThemeName } from "../src/themes/themes.ts";
import { embedBase, frameworkOf, skipOrFail } from "./available.ts";

// The examples run in a framework's embed app, addressed by its directory URL (`…/?id=`, §5.1 of
// the site export contract), alone on the page: the stage is the page's own `data-testid="stage"`,
// and the site's Reset (which reloads the iframe) is a reload.
//
// Every framework runs these specs (config.ts). They reach the examples only through what every
// adapter reproduces: `data-query-builder-part`, `data-node-id`, `data-query-builder-path`, roles
// and accessible names, `data-*` state and test ids the example sets itself; never a class name or
// a framework detail.

/** The framework under test, set by the app's playwright.config.ts. */
export const FRAMEWORK = frameworkOf(process.env.EXAMPLES_FRAMEWORK);
/** Where the e2e server mounts its embed (serve.ts). */
export const EMBED_BASE = embedBase(FRAMEWORK);
const AVAILABLE = listExampleSlugs(examplesApp(FRAMEWORK));
/** The framework's examples: a spec loops over these, never over a fixed list. */
export const EXAMPLES = AVAILABLE.map((slug) => ({ slug }));
export { THEMES };

/** The root of a query builder. */
export const ROOT = '[data-query-builder-part="root"]';

type Scope = Page | FrameLocator | Locator;

/**
 * Skips the running test (or, at the top of a spec file, the whole file) when the framework has
 * not every one of these examples: a framework may ship a subset of them. A complete framework
 * fails instead.
 */
export function requireExamples(...slugs: string[]) {
    const reason = skipOrFail(FRAMEWORK, AVAILABLE, slugs);
    test.skip(reason !== undefined, reason);
}

/** Opens an example in a theme and waits for its query builder to mount. */
export async function openExample(
    page: Page,
    slug: string,
    options: { theme?: ThemeName } = {},
) {
    requireExamples(slug);
    const params = new URLSearchParams({ id: slug });
    if (options.theme) params.set("theme", options.theme);
    await page.goto(`./?${params}`);
    const stage = page.getByTestId("stage");
    if (options.theme) {
        await expect(page.locator("body")).toHaveAttribute(
            "data-example-theme",
            options.theme,
        );
    }
    await expect(stage.locator(ROOT).first()).toBeVisible();
    return stage;
}

/** Opens an example as fragiola.com shows it: in an iframe of a same-origin page (serve.ts). */
export async function openHosted(
    page: Page,
    query: { id: string; theme?: string },
): Promise<FrameLocator> {
    requireExamples(query.id);
    await page.goto(`/host.html?${new URLSearchParams(query)}`);
    const frame = page.frameLocator('[data-testid="frame"]');
    await expect(frame.locator(ROOT).first()).toBeVisible();
    return frame;
}

/** The site's Reset: it reloads the example's frame. */
export async function reset(page: Page) {
    await page.reload();
    await expect(page.getByTestId("stage").locator(ROOT).first()).toBeVisible();
}

/** Collects console errors and uncaught exceptions for the page's lifetime. */
export function collectErrors(page: Page): string[] {
    const errors: string[] = [];
    page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(String(error)));
    return errors;
}

/** A part of a node: `part(scope, "rule", "age")`, or the part of any node. */
export function part(scope: Scope, name: string, nodeId?: string): Locator {
    const node = nodeId === undefined ? "" : `[data-node-id="${nodeId}"]`;
    return scope.locator(`[data-query-builder-part="${name}"]${node}`);
}

/** A rule's element, by its id. */
export const rule = (scope: Scope, nodeId: string) =>
    part(scope, "rule", nodeId);

/** A group's element, by its id. */
export const group = (scope: Scope, nodeId: string) =>
    part(scope, "group", nodeId);

/** Every rule of a scope. */
export const rules = (scope: Scope) => part(scope, "rule");

/** The ids of a group's children, in order (its list's items). */
export async function childIds(scope: Scope, groupId: string) {
    return part(scope, "rules", groupId)
        .locator(':scope > [data-query-builder-part="item"]')
        .evaluateAll((items) =>
            items.map((item) => item.getAttribute("data-node-id")),
        );
}

/** Picks an option of a select-only combobox (Fragiola UI's `Select`) by its label. */
export async function choose(
    page: Page,
    combobox: Locator,
    option: string | RegExp,
) {
    await combobox.click();
    await page
        .getByRole("option", {
            name: option,
            exact: typeof option === "string",
        })
        .click();
}

/** The element that has DOM focus: its part and its node. */
export function focused(page: Page) {
    return page.evaluate(() => {
        const element = document.activeElement as HTMLElement | null;
        return {
            part: element?.dataset.queryBuilderPart,
            nodeId: element?.dataset.nodeId,
        };
    });
}

/** What axe finds in the query builder of a page: each violation's id and its first targets. */
export async function axeViolations(page: Page): Promise<string[]> {
    const results = await new AxeBuilder({ page }).include(ROOT).analyze();
    return results.violations.map(
        (violation) =>
            `${violation.id}: ${violation.nodes
                .slice(0, 3)
                .map((node) => node.target.join(" "))
                .join(", ")}`,
    );
}

/** A point in a locator's box, at fractions of its width and height. */
export async function pointIn(locator: Locator, x = 0.5, y = 0.5) {
    const box = await locator.boundingBox();
    if (!box) throw new Error("no bounding box");
    return { x: box.x + box.width * x, y: box.y + box.height * y };
}

/** A mouse drag between two points, in steps, past the drag threshold. */
export async function drag(
    page: Page,
    from: { x: number; y: number },
    to: { x: number; y: number },
) {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + 6, from.y + 6, { steps: 4 });
    await page.mouse.move(to.x, to.y, { steps: 10 });
    await page.mouse.up();
}

/**
 * Waits until a page (or a frame) has painted twice: every event queued before it has been
 * handled and its render committed. A negative check runs after it, never after a fixed delay.
 */
export async function settled(target: Page | Frame) {
    await target.evaluate(
        () =>
            new Promise<void>((resolve) =>
                requestAnimationFrame(() =>
                    requestAnimationFrame(() => resolve()),
                ),
            ),
    );
}

/** The frame of a hosted example (`openHosted`'s iframe). */
export function hostedFrame(page: Page): Frame {
    const frame = page.frames().find((one) => one !== page.mainFrame());
    if (!frame) throw new Error("no hosted frame");
    return frame;
}
