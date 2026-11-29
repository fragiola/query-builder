// From Calendar (fragiola/calendar, scripts/size-report.ts), itself from Data Grid
// (fragiola/data-grid), same author and licence; extended into a gate (guidelines
// architecture/size-and-performance.md#enforcement). Reports the bundle size of every built file of
// `packages/*/dist`, then checks each budget of `size-budgets.json`: an entry's size is what an app
// importing it pays, the entry and every chunk it imports (transitively), each minified with
// rolldown's minifier (the one tsdown builds with), joined, then gzipped. An entry with `over` pays
// only what `over` does not already bring (a feature, always imported with the root). Exits non-zero
// when a budget is passed, or when an entry is missing without a `pending` reason (or is built while
// still marked pending). Run after `pnpm build`; CI writes the report to the job summary.
import { appendFileSync, existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative } from "node:path";
import { gzipSync } from "node:zlib";
import { builtFiles, chunksOf, siblingEntriesOf } from "./built-files.ts";

const root = join(import.meta.dirname, "..");

/** One budget of `size-budgets.json`. */
export interface Budget {
    /** what the report calls it (`core root`, `/format/sql`) */
    readonly name: string;
    /** the built entry, from the repository root (`packages/core/dist/index.js`) */
    readonly entry: string;
    /** the most bytes it may cost, minified and gzipped */
    readonly maxBytes: number;
    /** an entry always imported beside it: its files are not counted again */
    readonly over?: string;
    /** why the entry is not built yet (the Issue or Epic that builds it) */
    readonly pending?: string;
}

/** What a budget measured. */
export interface BudgetResult {
    readonly budget: Budget;
    readonly status: "pass" | "over" | "pending" | "missing" | "built-pending";
    readonly bytes?: number;
}

type Minify = (filename: string, code: string) => string;

/** rolldown's minifier, through the tsdown the core builds with. */
export async function loadMinify(): Promise<Minify> {
    const fromPackage = createRequire(
        join(root, "packages", "core", "package.json"),
    );
    const fromTsdown = createRequire(fromPackage.resolve("tsdown"));
    const { minifySync } = (await import(
        fromTsdown.resolve("rolldown/experimental")
    )) as {
        minifySync: (filename: string, code: string) => { code: string };
    };
    return (filename, code) => minifySync(filename, code).code;
}

/**
 * An entry and every chunk it imports, transitively, as absolute paths (the entry first): an
 * ng-packagr bundle's sibling entries (`siblingEntriesOf`) count as its chunks.
 */
export function closureOf(entry: string): string[] {
    const seen: string[] = [];
    const visit = (file: string) => {
        if (seen.includes(file) || !existsSync(file)) return;
        seen.push(file);
        const source = readFileSync(file, "utf8");
        for (const chunk of [
            ...chunksOf(source),
            ...(file.endsWith(".mjs") ? siblingEntriesOf(source) : []),
        ]) {
            visit(join(dirname(file), chunk));
        }
    };
    visit(entry);
    return seen;
}

/** The min + gzip bytes of files, minified one by one and gzipped together. */
export function minGzipBytes(files: readonly string[], minify: Minify): number {
    const code = files
        .map((file) => minify(file, readFileSync(file, "utf8")))
        .join("\n");
    return gzipSync(code).length;
}

/** Measures one budget against the built files under `base` (the repository root). */
export function measure(
    budget: Budget,
    minify: Minify,
    base: string = root,
): BudgetResult {
    const entry = join(base, budget.entry);
    if (!existsSync(entry)) {
        return { budget, status: budget.pending ? "pending" : "missing" };
    }
    if (budget.pending) return { budget, status: "built-pending" };
    const shared = new Set(
        budget.over ? closureOf(join(base, budget.over)) : [],
    );
    const bytes = minGzipBytes(
        closureOf(entry).filter((file) => !shared.has(file)),
        minify,
    );
    return { budget, bytes, status: bytes > budget.maxBytes ? "over" : "pass" };
}

/** The failures among results, one message each. */
export function budgetProblems(results: readonly BudgetResult[]): string[] {
    return results.flatMap(({ budget, bytes, status }) => {
        switch (status) {
            case "over":
                return [
                    `${budget.name}: ${bytes} B over its budget of ${budget.maxBytes} B (${budget.entry})`,
                ];
            case "missing":
                return [
                    `${budget.name}: ${budget.entry} is not built and has no pending reason`,
                ];
            case "built-pending":
                return [
                    `${budget.name}: ${budget.entry} is built: remove its "pending" from size-budgets.json`,
                ];
            default:
                return [];
        }
    });
}

/** The budgets of a `size-budgets.json` file. */
export function readBudgets(
    file = join(root, "size-budgets.json"),
): readonly Budget[] {
    return (JSON.parse(readFileSync(file, "utf8")) as { budgets: Budget[] })
        .budgets;
}

const kb = (bytes: number) => `${(bytes / 1024).toFixed(2)} KB`;

function fileTable(minify: Minify): string[] {
    const lines = [
        "| file | raw | gzip | min + gzip | imports |",
        "| --- | --- | --- | --- | --- |",
    ];
    for (const pkg of readdirSync(join(root, "packages"))) {
        const dist = join(root, "packages", pkg, "dist");
        if (!existsSync(dist)) {
            lines.push(`| packages/${pkg} | not built | | | |`);
            continue;
        }
        for (const name of builtFiles(dist)) {
            const file = join(dist, name);
            const source = readFileSync(file, "utf8");
            lines.push(
                `| ${pkg}/${name} | ${kb(Buffer.byteLength(source))} | ${kb(gzipSync(source).length)} | ${kb(minGzipBytes([file], minify))} | ${chunksOf(source).join(", ")} |`,
            );
        }
    }
    return lines;
}

function budgetTable(results: readonly BudgetResult[]): string[] {
    return [
        "| budget | entry | min + gzip | budget | status |",
        "| --- | --- | --- | --- | --- |",
        ...results.map(
            ({ budget, bytes, status }) =>
                `| ${budget.name} | ${budget.entry}${budget.over ? ` (over ${relative("packages", budget.over)})` : ""} | ${bytes === undefined ? "—" : `${bytes} B (${kb(bytes)})`} | ${budget.maxBytes} B | ${status === "pending" ? `pending: ${budget.pending}` : status} |`,
        ),
    ];
}

async function main() {
    const minify = await loadMinify();
    const results = readBudgets().map((budget) => measure(budget, minify));
    const report = [
        "### Size budgets",
        "",
        ...budgetTable(results),
        "",
        "### Bundle sizes",
        "",
        ...fileTable(minify),
        "",
        "min + gzip: rolldown's minifier, then gzip; a budget counts an entry with the chunks it imports.",
        "",
    ].join("\n");
    process.stdout.write(report);
    const summary = process.env.GITHUB_STEP_SUMMARY;
    if (summary) appendFileSync(summary, report);
    const problems = budgetProblems(results);
    if (problems.length > 0) {
        console.error(`\nSize budgets failed:\n${problems.join("\n")}`);
        process.exit(1);
    }
}

// only when run, not when a test imports it
if (import.meta.main) {
    await main();
}
