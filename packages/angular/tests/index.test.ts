import { readFileSync } from "node:fs";
import { join } from "node:path";
import * as core from "@fragiola/query-builder";
import * as coreDrag from "@fragiola/query-builder/drag-and-drop";
import * as coreSql from "@fragiola/query-builder/format/sql";
import * as coreParseSql from "@fragiola/query-builder/parse/sql";
import { describe, expect, it } from "vitest";
import * as dragAndDrop from "../drag-and-drop/public-api";
import * as sql from "../format/sql/public-api";
import * as parseSql from "../parse/sql/public-api";
import * as angular from "../src/public-api";

const read = (path: string) =>
    readFileSync(join(import.meta.dirname, "..", path), "utf-8");

/** The package's own runtime exports: the documented API. */
const OWN = [
    "QUERY_BUILDER",
    "QueryBuilderChildTemplate",
    "QueryBuilderCombinator",
    "QueryBuilderEmpty",
    "QueryBuilderField",
    "QueryBuilderGroup",
    "QueryBuilderHandle",
    "QueryBuilderItem",
    "QueryBuilderNot",
    "QueryBuilderOperator",
    "QueryBuilderRoot",
    "QueryBuilderRule",
    "QueryBuilderRules",
    "QueryBuilderValue",
    "QueryBuilderValueSource",
    "injectGroup",
    "injectGroupCombinator",
    "injectQueryBuilder",
    "injectRule",
    "injectRuleField",
    "injectRuleOperator",
    "injectRuleValue",
    "injectRuleValueSource",
];

describe("@fragiola/query-builder-angular", () => {
    it("re-exports the whole core, identical", () => {
        expect(read("src/public-api.ts")).toMatch(
            /^export \* from "@fragiola\/query-builder";$/m,
        );
        for (const [name, value] of Object.entries(core)) {
            expect((angular as Record<string, unknown>)[name], name).toBe(
                value,
            );
        }
    });

    it("exports exactly the documented runtime API besides the core", () => {
        const own = Object.keys(angular).filter((name) => !(name in core));
        expect(own.sort()).toEqual([...OWN].sort());
        // every directive is in QUERY_BUILDER, for a component's imports
        expect(
            angular.QUERY_BUILDER.map((directive) => directive.name).sort(),
        ).toEqual(OWN.filter((name) => name.startsWith("QueryBuilder")).sort());
    });

    it("mirrors the core's subpaths, plus the entries' shared internal one", () => {
        const pkg = JSON.parse(read("package.json")) as { exports: object };
        const corePkg = JSON.parse(read("../core/package.json")) as {
            exports: object;
        };
        expect(
            Object.keys(pkg.exports).filter((key) => key !== "./internal"),
        ).toEqual(Object.keys(corePkg.exports));
        expect(sql.formatSql).toBe(coreSql.formatSql);
        expect(parseSql.parseSql).toBe(coreParseSql.parseSql);
        expect(dragAndDrop.dragAndDrop).toBe(coreDrag.dragAndDrop);
        expect(dragAndDrop.DropIndicator.name).toBe("DropIndicator");
    });

    it("builds every subpath as an ng-packagr entry of its own", () => {
        const pkg = JSON.parse(read("package.json")) as {
            exports: Record<string, unknown>;
        };
        for (const key of Object.keys(pkg.exports)) {
            if (key === "." || key === "./package.json") continue;
            expect(
                () => read(`${key.slice(2)}/ng-package.json`),
                key,
            ).not.toThrow();
        }
    });
});
