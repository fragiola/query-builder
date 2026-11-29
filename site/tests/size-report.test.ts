// The size gate (scripts/size-report.ts): every budget of the Epic is in size-budgets.json, an
// entry over its budget fails, an entry not built fails unless it names what builds it, and an
// entry with `over` pays only what the other entry does not already bring.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import {
    type Budget,
    budgetProblems,
    closureOf,
    loadMinify,
    measure,
    readBudgets,
} from "../../scripts/size-report.ts";

const KB = 1024;
const dir = mkdtempSync(join(tmpdir(), "query-builder-size-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

/** Writes built files under `<dir>/packages/core/dist`. */
function dist(files: Record<string, string>): void {
    const path = join(dir, "packages", "core", "dist");
    mkdirSync(path, { recursive: true });
    for (const [name, code] of Object.entries(files)) {
        writeFileSync(join(path, name), code);
    }
}

/** Code that does not compress away: `count` distinct exported constants. */
function code(prefix: string, count: number): string {
    return Array.from(
        { length: count },
        (_, index) =>
            `export const ${prefix}${index} = ${(index * 7919) % 104729} * Math.random() + "${prefix}${(index * 31) % 997}";`,
    ).join("\n");
}

describe("the size budgets", () => {
    it("hold every budget of the Epic, in bytes", () => {
        const byName = Object.fromEntries(
            readBudgets().map((budget) => [budget.name, budget]),
        );
        const expected: Record<string, number> = {
            "core root": 7 * KB,
            "core /command-descriptions": 1 * KB,
            "core /format/sql": 2 * KB,
            "core /format/mongodb": 1.5 * KB,
            "core /format/jsonlogic": 1.5 * KB,
            "core /format/cel": 1.5 * KB,
            "core /parse/sql": 4 * KB,
            "core /parse/jsonlogic": 1.5 * KB,
            "core /parse/mongodb": 1.5 * KB,
            "core /drag-and-drop": 2.5 * KB,
            "react root": 4 * KB,
            "react /drag-and-drop": 1 * KB,
            "vue root": 5 * KB,
            "vue /drag-and-drop": 1 * KB,
            "angular root": 7 * KB,
            "angular /drag-and-drop": 1 * KB,
        };
        expect(
            Object.fromEntries(
                Object.entries(byName).map(([name, budget]) => [
                    name,
                    budget.maxBytes,
                ]),
            ),
        ).toEqual(expected);
        expect(byName["core /drag-and-drop"]?.over).toBe(
            "packages/core/dist/index.js",
        );
    });

    it("fails a planted entry over its budget, and passes it under", async () => {
        const minify = await loadMinify();
        dist({ "big.js": code("big", 400) });
        const over: Budget = {
            name: "big",
            entry: "packages/core/dist/big.js",
            maxBytes: KB,
        };
        const result = measure(over, minify, dir);
        expect(result.status).toBe("over");
        expect(budgetProblems([result])).toEqual([
            `big: ${result.bytes} B over its budget of 1024 B (packages/core/dist/big.js)`,
        ]);
        expect(
            measure({ ...over, maxBytes: 100 * KB }, minify, dir).status,
        ).toBe("pass");
    });

    it("counts the chunks an entry imports, and not those of `over`", async () => {
        const minify = await loadMinify();
        dist({
            "root.js": `import "./shared.js";\n${code("root", 20)}`,
            "shared.js": code("shared", 300),
            "feature.js": `import "./shared.js";\nimport "./own.js";\n${code("feature", 5)}`,
            "own.js": code("own", 5),
        });
        expect(
            closureOf(join(dir, "packages/core/dist/feature.js")).map((file) =>
                file.slice(dir.length + "/packages/core/dist/".length),
            ),
        ).toEqual(["feature.js", "shared.js", "own.js"]);
        const alone = measure(
            {
                name: "feature",
                entry: "packages/core/dist/feature.js",
                maxBytes: 100 * KB,
            },
            minify,
            dir,
        );
        const over = measure(
            {
                name: "feature",
                entry: "packages/core/dist/feature.js",
                over: "packages/core/dist/root.js",
                maxBytes: 100 * KB,
            },
            minify,
            dir,
        );
        expect(over.bytes).toBeLessThan((alone.bytes ?? 0) / 3);
    });

    it("counts the sibling entries an ng-packagr bundle imports by the package's name, not the core", () => {
        const fesm = join(dir, "packages/angular/dist/fesm2022");
        mkdirSync(fesm, { recursive: true });
        writeFileSync(
            join(fesm, "fragiola-x-angular.mjs"),
            `import { a } from "@fragiola/x-angular/internal";\nimport { b } from "@fragiola/x";\nimport "./chunk.mjs";\n${code("root", 5)}`,
        );
        writeFileSync(
            join(fesm, "fragiola-x-angular-internal.mjs"),
            code("internal", 5),
        );
        writeFileSync(join(fesm, "chunk.mjs"), code("chunk", 5));
        expect(
            closureOf(join(fesm, "fragiola-x-angular.mjs")).map((file) =>
                file.slice(fesm.length + 1),
            ),
        ).toEqual([
            "fragiola-x-angular.mjs",
            "chunk.mjs",
            "fragiola-x-angular-internal.mjs",
        ]);
    });

    it("reports an entry not built as pending only when it names what builds it", async () => {
        const minify = await loadMinify();
        const pending: Budget = {
            name: "later",
            entry: "packages/core/dist/later.js",
            maxBytes: KB,
            pending: "Issue #4",
        };
        expect(measure(pending, minify, dir).status).toBe("pending");
        expect(budgetProblems([measure(pending, minify, dir)])).toEqual([]);
        const { pending: _, ...missing } = pending;
        expect(budgetProblems([measure(missing, minify, dir)])).toEqual([
            "later: packages/core/dist/later.js is not built and has no pending reason",
        ]);
        dist({ "later.js": "export const x = 1;" });
        expect(budgetProblems([measure(pending, minify, dir)])).toEqual([
            'later: packages/core/dist/later.js is built: remove its "pending" from size-budgets.json',
        ]);
    });
});
