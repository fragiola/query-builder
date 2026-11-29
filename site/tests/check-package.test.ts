// The package check's rules (scripts/check-package.ts), each against a planted sample. From
// Calendar (fragiola/calendar, site/tests/check-package.test.ts), same author and licence.
import { describe, expect, it } from "vitest";
import {
    ADAPTERS,
    exportProblems,
    publishedExportsProblems,
    unlistedPackages,
} from "../../scripts/check-package.ts";

describe("the package check", () => {
    it("lists no adapter yet, and fails a package that is neither the core nor listed", () => {
        expect(ADAPTERS).toEqual([]);
        expect(unlistedPackages(["core"])).toEqual([]);
        expect(unlistedPackages(["core", "react"])).toEqual(["react"]);
        expect(unlistedPackages(["core", "react"], ["react"])).toEqual([]);
    });

    it("refuses a published source condition, a target outside dist or one the tarball lacks", () => {
        expect(
            exportProblems({
                ".": {
                    "@fragiola/source": "./src/index.ts",
                    types: "./dist/index.d.ts",
                },
            }),
        ).toEqual([
            'exports["."]: the "@fragiola/source" condition is published',
            'exports["."]["@fragiola/source"]: "./src/index.ts" is not in dist',
        ]);
        expect(
            exportProblems(
                { "./format/sql": { import: "./dist/format-sql.js" } },
                new Set(["./dist/index.js"]),
            ),
        ).toEqual([
            'exports["./format/sql"]["import"]: "./dist/format-sql.js" is not in the tarball',
        ]);
        expect(exportProblems({ "./package.json": "./package.json" })).toEqual(
            [],
        );
    });

    it("wants the published exports to be the repo's without the source condition", () => {
        const exports = {
            ".": {
                "@fragiola/source": "./src/index.ts",
                types: "./dist/index.d.ts",
                default: "./dist/index.js",
            },
        };
        expect(
            publishedExportsProblems(exports, {
                ".": { types: "./dist/index.d.ts", default: "./dist/index.js" },
            }),
        ).toEqual([]);
        expect(
            publishedExportsProblems(exports, {
                ".": { default: "./dist/index.js" },
            }),
        ).toHaveLength(1);
    });
});
