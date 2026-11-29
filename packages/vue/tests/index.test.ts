import { readFileSync } from "node:fs";
import { join } from "node:path";
import * as core from "@fragiola/query-builder";
import * as coreDrag from "@fragiola/query-builder/drag-and-drop";
import * as coreSql from "@fragiola/query-builder/format/sql";
import * as coreParseSql from "@fragiola/query-builder/parse/sql";
import { describe, expect, it } from "vitest";
import * as dragAndDrop from "../src/drag-and-drop";
import * as sql from "../src/format/sql";
import * as vue from "../src/index";
import * as parseSql from "../src/parse/sql";

const read = (path: string) =>
    readFileSync(join(import.meta.dirname, "..", path), "utf-8");

/** The package's own runtime exports, and the primitives of the namespace: the documented API. */
const OWN = [
    "QueryBuilder",
    "useGroup",
    "useGroupCombinator",
    "useQueryBuilder",
    "useRule",
    "useRuleField",
    "useRuleOperator",
    "useRuleValue",
    "useRuleValueSource",
];
const PRIMITIVES = [
    "Combinator",
    "Empty",
    "Group",
    "Handle",
    "Not",
    "Root",
    "Rule",
    "Rules",
];

describe("@fragiola/query-builder-vue", () => {
    it("re-exports the whole core, identical", () => {
        expect(read("src/index.ts")).toMatch(
            /^export \* from "@fragiola\/query-builder";$/m,
        );
        for (const [name, value] of Object.entries(core)) {
            expect((vue as Record<string, unknown>)[name], name).toBe(value);
        }
    });

    it("exports exactly the documented runtime API besides the core", () => {
        const own = Object.keys(vue).filter((name) => !(name in core));
        expect(own.sort()).toEqual(OWN);
        expect(Object.keys(vue.QueryBuilder).sort()).toEqual(PRIMITIVES);
    });

    it("mirrors the core's subpaths", () => {
        const pkg = JSON.parse(read("package.json")) as { exports: object };
        const corePkg = JSON.parse(read("../core/package.json")) as {
            exports: object;
        };
        expect(Object.keys(pkg.exports)).toEqual(Object.keys(corePkg.exports));
        expect(sql.formatSql).toBe(coreSql.formatSql);
        expect(parseSql.parseSql).toBe(coreParseSql.parseSql);
        expect(dragAndDrop.dragAndDrop).toBe(coreDrag.dragAndDrop);
        expect(dragAndDrop.DropIndicator).toMatchObject({
            name: "QueryBuilderDropIndicator",
        });
    });
});
