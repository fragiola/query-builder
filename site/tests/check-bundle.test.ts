// The bundle guard (scripts/check-bundle.ts) against planted builds: an entry whose source maps
// name another subpath's folder, through a chunk too, fails; its own folders and shared core code
// pass.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { bundleProblems, PURE, SUBPATHS } from "../../scripts/check-bundle.ts";

const dirs: string[] = [];
afterAll(() => {
    for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
});

/** A package whose `dist` holds each file with a source map naming `sources` (from `src/`). */
function built(
    files: Record<string, { imports?: string[]; sources: string[] }>,
) {
    const dir = mkdtempSync(join(tmpdir(), "query-builder-bundle-"));
    dirs.push(dir);
    mkdirSync(join(dir, "dist"));
    for (const [name, { imports = [], sources }] of Object.entries(files)) {
        writeFileSync(
            join(dir, "dist", name),
            `${imports.map((chunk) => `import "./${chunk}";`).join("\n")}\nexport {};\n`,
        );
        writeFileSync(
            join(dir, "dist", `${name}.map`),
            JSON.stringify({
                version: 3,
                sources: sources.map((s) => `../${s}`),
            }),
        );
    }
    return dir;
}

describe("the bundle guard", () => {
    it("guards the command descriptions, the drag-and-drop feature and every formatter and parser", () => {
        expect(SUBPATHS.map((subpath) => subpath.entry)).toEqual([
            "command-descriptions.js",
            "drag-and-drop.js",
            "format-sql.js",
            "format-mongodb.js",
            "format-jsonlogic.js",
            "format-cel.js",
            "parse-sql.js",
            "parse-jsonlogic.js",
            "parse-mongodb.js",
        ]);
    });

    it("passes a root and subpaths that carry only their own code", () => {
        const dir = built({
            "index.js": {
                imports: ["model.js"],
                sources: ["src/index.ts"],
            },
            "model.js": { sources: ["src/model/query-builder-model.ts"] },
            "drag-and-drop.js": {
                imports: ["model.js"],
                sources: ["src/features/drag-and-drop/index.ts"],
            },
            "format-sql.js": {
                sources: [
                    "src/format/sql/index.ts",
                    "src/format/shared/walk.ts",
                ],
            },
        });
        expect(bundleProblems(dir)).toEqual([]);
    });

    it("fails a root that carries a feature, a formatter or a parser, through a chunk too", () => {
        const dir = built({
            "index.js": {
                imports: ["chunk.js"],
                sources: ["src/index.ts", "src/format/sql/format-sql.ts"],
            },
            "chunk.js": {
                sources: [
                    "src/features/drag-and-drop/drag-session.ts",
                    "src/parse/shared/tokens.ts",
                ],
            },
        });
        expect(bundleProblems(dir)).toEqual([
            "index.js carries src/format/sql/format-sql.ts",
            "index.js carries src/features/drag-and-drop/drag-session.ts",
            "index.js carries src/parse/shared/tokens.ts",
        ]);
    });

    it("passes a formatter that carries a pure root module, and fails one that carries model code", () => {
        expect(PURE).toEqual(["src/document/split-values.ts"]);
        expect(
            SUBPATHS.filter((subpath) => subpath.pure).map(
                (subpath) => subpath.entry,
            ),
        ).toEqual(
            SUBPATHS.map((subpath) => subpath.entry).filter((entry) =>
                /^(format|parse)-/.test(entry),
            ),
        );
        const dir = built({
            "index.js": { imports: ["split.js"], sources: ["src/index.ts"] },
            "split.js": { sources: ["src/document/split-values.ts"] },
            "format-sql.js": {
                imports: ["split.js"],
                sources: [
                    "src/format/sql/index.ts",
                    "src/format/shared/walk.ts",
                ],
            },
            "parse-sql.js": {
                imports: ["model.js"],
                sources: ["src/parse/sql/index.ts"],
            },
            "model.js": {
                sources: [
                    "src/commands/values.ts",
                    "src/model/query-builder-model.ts",
                ],
            },
        });
        expect(bundleProblems(dir)).toEqual([
            "parse-sql.js carries src/commands/values.ts",
            "parse-sql.js carries src/model/query-builder-model.ts",
        ]);
    });

    it("fails a formatter that carries another one, and a root that is not built", () => {
        const dir = built({
            "index.js": { sources: ["src/index.ts"] },
            "format-cel.js": {
                sources: ["src/format/cel/index.ts", "src/format/sql/quote.ts"],
            },
        });
        expect(bundleProblems(dir)).toEqual([
            "format-cel.js carries src/format/sql/quote.ts",
        ]);
        expect(bundleProblems(built({}))).toEqual(["index.js is not built"]);
    });
});
