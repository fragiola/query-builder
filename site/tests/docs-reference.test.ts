// The API reference is written by hand (guidelines docs/site.md: a hand-written `## Props` table per
// part), and this test keeps it honest: it reads the sources with regular expressions and fails
// when the pages drift from them.
//
// - every export of @fragiola/query-builder-react (index.ts, and its /drag-and-drop entry) is named
//   on an api/*.mdx page; every `QueryBuilder.<Part>` (and `DropIndicator`) has its page,
//   api/<kebab-case>.mdx, whose `## Props` rows are exactly its `<Part>Props` interface's own
//   fields, whose `## State` rows are its state's fields, and which names its
//   `data-query-builder-part`;
// - every hook has its `## <hook>` section on api/hooks.mdx, and every field of the hooks' state and
//   result interfaces is a row there;
// - every `get` and `is` key, every member of the model, its options, its controls, its events and
//   its error codes are on api/model.mdx; every key of the engine and of the drag feature, and every
//   member of the engine, on api/engine.mdx; every field of the document's types on
//   api/json-document.mdx;
// - every export of each formatter and parser subpath is on api/formats.mdx;
// - every export of @fragiola/query-builder-vue (index.ts, and its /drag-and-drop entry) besides
//   the core's, and every part of its QueryBuilder namespace (the React parts), is on api/vue.mdx,
//   each part a row of its components table;
// - every export of @fragiola/query-builder-angular (src/public-api.ts, and its /drag-and-drop
//   entry) besides the core's is on api/angular.mdx, every directive of `QUERY_BUILDER` (and
//   `DropIndicator`) a row of its directives table;
// - every example is linked (`/examples/<id>`) or embedded (`<Example id="<id>"`) from a page.
//
// Interfaces are read the way Calendar's test reads them: fields are the 4-space-indented
// `name?:` lines of an `export interface … {` block, enough for this codebase's formatting (Biome).

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { exportedNames } from "../../scripts/exported-names.ts";
import { readPages } from "../contract.ts";
import { DOCS_DIR } from "../sources.ts";

const ROOT = join(import.meta.dirname, "../..");
const REACT_SRC = join(ROOT, "packages/react/src");
const CORE_SRC = join(ROOT, "packages/core/src");
const EXAMPLES = join(ROOT, "examples/react/src/examples");

const read = (path: string) => readFileSync(path, "utf-8");
const page = (slug: string) => read(join(DOCS_DIR, "api", `${slug}.mdx`));
const apiPages = () =>
    [...readPages(DOCS_DIR)].filter(([path]) => path.startsWith("api/"));

/** `DropIndicator` → `drop-indicator`. */
const kebab = (name: string) =>
    name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

/** Every source file of the React package, by path. */
function sourcesOf(dir: string): Map<string, string> {
    const files = new Map<string, string>();
    for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) {
            for (const [each, source] of sourcesOf(path)) {
                files.set(each, source);
            }
        } else if (/\.tsx?$/.test(name)) {
            files.set(path, read(path));
        }
    }
    return files;
}

/**
 * The fields of `export interface <name> … { … }` in `source` (undefined when absent), and the
 * state its heritage gives the primitive props (`DivPrimitiveProps<GroupState<T>>` → `GroupState`).
 */
function interfaceFields(
    source: string,
    name: string,
): { fields: string[]; state: string | undefined } | undefined {
    const declared = new RegExp(
        `export interface ${name}\\b([^{]*)\\{(?:\\}|([\\s\\S]*?)\\n\\})`,
    ).exec(source);
    if (!declared) return undefined;
    const fields = [
        ...(declared[2] ?? "").matchAll(
            /^ {4}(?:readonly )?"?([\w-]+)"?\??:/gm,
        ),
    ].map((field) => field[1] ?? "");
    const state = /PrimitiveProps<(\w+)/.exec(declared[1] ?? "")?.[1];
    return { fields, state };
}

/** The members of an interface of methods (`run<…>(`, `use(`), at 4 spaces. */
function interfaceMethods(source: string, name: string): string[] {
    const body =
        new RegExp(
            `export interface ${name}\\b[^{]*\\{([\\s\\S]*?)\\n\\}`,
        ).exec(source)?.[1] ?? "";
    return [...body.matchAll(/^ {4}(?:readonly )?(\w+)(?:[<(]|: \{)/gm)].map(
        (member) => member[1] ?? "",
    );
}

/** The first-cell names of every markdown table row: `` | `name(…)` | `` gives `name`. */
function tableRowNames(mdx: string): Set<string> {
    const names = new Set<string>();
    for (const match of mdx.matchAll(/^\| `([^`]+)`/gm)) {
        const cell = match[1] ?? "";
        names.add(cell.split(/[(<\s]/)[0] ?? cell);
    }
    return names;
}

/** The part of a page under `## <heading>`, up to the next `##`. */
function section(mdx: string, heading: string): string | undefined {
    const start = mdx.search(new RegExp(`^## ${heading}$`, "m"));
    if (start < 0) return undefined;
    const rest = mdx.slice(start).replace(/^.*\n/, "");
    const end = rest.search(/^## /m);
    return end < 0 ? rest : rest.slice(0, end);
}

/** `name` appears in the page as code: `` `name` ``, `` `name<…>` ``, `` `name(…)` ``, `` `name.x` ``. */
const mentions = (mdx: string, name: string) =>
    new RegExp(`\`${name.replace(/[$.]/g, "\\$&")}[\`<(. ]`).test(mdx);

const sources = sourcesOf(REACT_SRC);
const index = read(join(REACT_SRC, "index.ts"));
const dragAndDropEntry = read(join(REACT_SRC, "drag-and-drop/index.ts"));

/** The parts: `QueryBuilder.<Part>`, and the drag feature's `DropIndicator`. */
const PARTS = [
    ...exportedNames(read(join(REACT_SRC, "parts.ts"))),
    "DropIndicator",
];

/** Where a part's component (and its props interface) lives. */
const partFile = (name: string) =>
    name === "DropIndicator"
        ? join(REACT_SRC, "drag-and-drop/drop-indicator.tsx")
        : join(REACT_SRC, "components", `${kebab(name)}.tsx`);

/** The interface `name` wherever the React package declares it. */
function reactInterface(name: string) {
    for (const source of sources.values()) {
        const fields = interfaceFields(source, name);
        if (fields) return fields;
    }
    return undefined;
}

describe("the React reference", () => {
    it("names every export of the React package on an api page", () => {
        const pages = apiPages();
        const names = [
            ...exportedNames(index),
            ...exportedNames(dragAndDropEntry),
        ];
        expect(names).toContain("QueryBuilder");
        expect(names).toContain("useRuleValue");
        for (const name of names) {
            expect(
                pages.some(([, mdx]) => mentions(mdx, name)),
                `${name} is on an api/*.mdx page`,
            ).toBe(true);
        }
    });

    it("gives every part its page, its exact ## Props table, its state and its part name", () => {
        expect(PARTS).toEqual([
            "Combinator",
            "Empty",
            "Group",
            "Handle",
            "Not",
            "Root",
            "Rule",
            "Rules",
            "DropIndicator",
        ]);
        for (const name of PARTS) {
            const slug = kebab(name);
            const source = read(partFile(name));
            const props = interfaceFields(source, `${name}Props`);
            expect(props, `${name}Props in ${partFile(name)}`).toBeDefined();
            const mdx = page(slug);
            const table = section(mdx, "Props");
            expect(table, `## Props on api/${slug}.mdx`).toBeDefined();
            expect(
                [...tableRowNames(table ?? "")].sort(),
                `the ## Props rows of api/${slug}.mdx are ${name}Props' own fields`,
            ).toEqual([...(props?.fields ?? [])].sort());
            // the element's props and the primitive props, linked from every part but the root
            expect(table, `api/${slug}.mdx names the common props`).toMatch(
                /common props/,
            );
            const state = props?.state
                ? reactInterface(props.state)
                : undefined;
            expect(state, `${name}'s state interface`).toBeDefined();
            const states = tableRowNames(section(mdx, "State") ?? "");
            for (const field of state?.fields ?? []) {
                expect(
                    states.has(field),
                    `api/${slug}.mdx ## State: ${props?.state}.${field}`,
                ).toBe(true);
            }
            expect(mdx, `api/${slug}.mdx names its part`).toContain(
                `data-query-builder-part="${slug}"`,
            );
        }
    });

    it("lists the primitive props on the root page", () => {
        const fields =
            interfaceFields(
                read(join(REACT_SRC, "utils/use-render.ts")),
                "PrimitiveProps",
            )?.fields ?? [];
        expect(fields).toEqual(["render", "className", "style", "ref"]);
        const rows = tableRowNames(section(page("root"), "Common props") ?? "");
        for (const field of fields) {
            expect(rows.has(field), `PrimitiveProps.${field}`).toBe(true);
        }
    });

    it("gives every hook its section and every field of its state and result a row", () => {
        const mdx = page("hooks");
        const rows = tableRowNames(mdx);
        const hooks = exportedNames(index).filter((name) =>
            /^use[A-Z]/.test(name),
        );
        expect(hooks.length).toBe(8);
        for (const hook of hooks) {
            expect(mdx, `## ${hook} on api/hooks.mdx`).toMatch(
                new RegExp(`^## \`?${hook}\`?$`, "m"),
            );
        }
        const hookTypes = exportedNames(index).filter(
            (name) =>
                /State$|Result$/.test(name) &&
                [...sources].some(
                    ([path, source]) =>
                        path.includes("/hooks/") &&
                        interfaceFields(source, name),
                ),
        );
        expect(hookTypes).toContain("ControlResult");
        expect(hookTypes).toContain("RuleValueState");
        for (const name of hookTypes) {
            for (const field of reactInterface(name)?.fields ?? []) {
                expect(rows.has(field), `api/hooks.mdx: ${name}.${field}`).toBe(
                    true,
                );
            }
        }
    });
});

describe("the Vue reference", () => {
    const VUE_SRC = join(ROOT, "packages/vue/src");
    const vueIndex = read(join(VUE_SRC, "index.ts"));
    const vueDragAndDrop = read(join(VUE_SRC, "drag-and-drop/index.ts"));
    const mdx = page("vue");

    it("re-exports the core and exports the QueryBuilder namespace from parts.ts", () => {
        expect(vueIndex).toMatch(
            /^export \* from "@fragiola\/query-builder";$/m,
        );
        expect(vueIndex).toMatch(/export \* as QueryBuilder from "\.\/parts"/);
        expect(vueDragAndDrop).toMatch(
            /^export \* from "@fragiola\/query-builder\/drag-and-drop";$/m,
        );
    });

    it("names every export of the Vue package, and of its /drag-and-drop entry, on api/vue.mdx", () => {
        const names = [
            ...exportedNames(vueIndex),
            ...exportedNames(vueDragAndDrop),
        ];
        expect(names).toContain("useRuleValue");
        expect(names).toContain("DropIndicatorSlots");
        expect(names.filter((name) => !mentions(mdx, name))).toEqual([]);
        expect(mdx).toContain("@fragiola/query-builder-vue/drag-and-drop");
    });

    it("lists every part, the React package's, as a row of its components table", () => {
        const vueParts = exportedNames(read(join(VUE_SRC, "parts.ts")));
        expect([...vueParts].sort()).toEqual(
            [...exportedNames(read(join(REACT_SRC, "parts.ts")))].sort(),
        );
        for (const name of vueParts) {
            expect(mdx, `QueryBuilder.${name}`).toMatch(
                new RegExp(`^\\| \`QueryBuilder\\.${name}\` \\|`, "m"),
            );
        }
        expect(mdx).toMatch(/^\| `DropIndicator` \|/m);
    });

    it("maps every common React prop of a part to Vue", () => {
        const table = section(mdx, "How React's props map") ?? "";
        for (const prop of ["render", "className", "ref", "onAnnounce"]) {
            expect(table, `React's ${prop}`).toMatch(
                new RegExp(`^\\| \`${prop}[\`={]`, "m"),
            );
        }
    });
});

describe("the Angular reference", () => {
    const ANGULAR = join(ROOT, "packages/angular");
    const angularIndex = read(join(ANGULAR, "src/public-api.ts"));
    const angularDragAndDrop = read(
        join(ANGULAR, "drag-and-drop/public-api.ts"),
    );
    const directives = join(ANGULAR, "src/lib/directives");
    const mdx = page("angular");

    it("re-exports the core and the drag feature", () => {
        expect(angularIndex).toMatch(
            /^export \* from "@fragiola\/query-builder";$/m,
        );
        expect(angularDragAndDrop).toMatch(
            /^export \* from "@fragiola\/query-builder\/drag-and-drop";$/m,
        );
    });

    it("names every export of the Angular package, and of its /drag-and-drop entry, on api/angular.mdx", () => {
        const names = [
            ...exportedNames(angularIndex),
            ...exportedNames(angularDragAndDrop),
        ];
        expect(names).toContain("injectRuleValue");
        expect(names).toContain("DropIndicatorContext");
        expect(names.filter((name) => !mentions(mdx, name))).toEqual([]);
        expect(mdx).toContain("@fragiola/query-builder-angular/drag-and-drop");
    });

    it("lists every directive, the React parts and the controls, as a row of its directives table", () => {
        const selectors = [
            ...readdirSync(directives).map((file) =>
                read(join(directives, file)),
            ),
            read(join(ANGULAR, "drag-and-drop/drop-indicator.directive.ts")),
        ].flatMap((source) =>
            [...source.matchAll(/selector: "(ng-template)?\[(\w+)\]"/g)].map(
                ([, template, name]) => ({
                    name: name ?? "",
                    // a structural directive's row is `*name`
                    structural: template !== undefined,
                }),
            ),
        );
        expect(selectors).toHaveLength(15);
        expect(
            selectors.filter((one) => one.structural).map((one) => one.name),
        ).toEqual([
            "queryBuilderChild",
            "queryBuilderEmpty",
            "queryBuilderDropIndicator",
        ]);
        for (const { name, structural } of selectors) {
            const row = structural ? `\\*${name}` : `\\[${name}\\]`;
            expect(mdx, name).toMatch(new RegExp(`^\\| \`${row}\` \\|`, "m"));
        }
    });

    it("maps every common React prop of a part to Angular", () => {
        const table = section(mdx, "How React's props map") ?? "";
        for (const prop of ["render", "className", "ref", "onAnnounce"]) {
            expect(table, `React's ${prop}`).toMatch(
                new RegExp(`^\\| \`${prop}[\`={]`, "m"),
            );
        }
        expect(table).toContain("children function");
        expect(table).toContain("useRuleField()");
    });
});

describe("the core reference", () => {
    const queries = read(join(CORE_SRC, "state/queries.ts"));
    const model = read(join(CORE_SRC, "model/query-builder-model.ts"));

    it("puts every get and is key, and every member of the model, on api/model.mdx", () => {
        const mdx = page("model");
        for (const map of ["GetMap", "IsMap"]) {
            const keys = interfaceFields(queries, map)?.fields ?? [];
            expect(keys.length, map).toBeGreaterThan(0);
            for (const key of keys) {
                expect(mentions(mdx, key), `${map} "${key}"`).toBe(true);
            }
        }
        const members = interfaceMethods(model, "QueryBuilderModel");
        expect(members).toEqual([
            "run",
            "can",
            "check",
            "get",
            "is",
            "use",
            "subscribe",
            "dispatch",
        ]);
        for (const member of members) {
            expect(mentions(mdx, member), `QueryBuilderModel.${member}`).toBe(
                true,
            );
        }
    });

    it("puts the options, the controls, the middleware, the events and the error codes on api/model.mdx", () => {
        const mdx = page("model");
        const rows = tableRowNames(mdx);
        const config = read(join(CORE_SRC, "config/config-types.ts"));
        const commands = read(join(CORE_SRC, "commands/command-types.ts"));
        const fields = [
            ...(interfaceFields(config, "QueryBuilderOptions")?.fields ?? []),
            ...(interfaceFields(queries, "RuleControls")?.fields ?? []),
            ...(interfaceFields(model, "CommandEvent")?.fields ?? []),
            ...(interfaceFields(model, "RunOptions")?.fields ?? []),
        ];
        expect(fields).toContain("maxLevels");
        for (const field of fields) {
            expect(
                rows.has(field) || mentions(mdx, field),
                `api/model.mdx: ${field}`,
            ).toBe(true);
        }
        const codes = [
            ...(/export type CommandErrorCode =([^;]*);/
                .exec(commands)?.[1]
                ?.matchAll(/"(\w+)"/g) ?? []),
        ].map((code) => code[1] ?? "");
        expect(codes).toContain("vetoed");
        for (const code of codes) {
            expect(rows.has(code), `CommandErrorCode "${code}"`).toBe(true);
        }
        for (const name of [
            "createQueryBuilderModel",
            "veto",
            "MiddlewareContext",
            "Middleware",
        ]) {
            expect(mentions(mdx, name), name).toBe(true);
        }
    });

    it("puts every key of the engine and of the drag feature, and its members, on api/engine.mdx", () => {
        const mdx = page("engine");
        const engineTypes = read(join(CORE_SRC, "engine/engine-types.ts"));
        const engine = read(join(CORE_SRC, "engine/query-builder-engine.ts"));
        const drag = read(
            join(CORE_SRC, "features/drag-and-drop/drag-and-drop.ts"),
        );
        const keys = [
            ...(interfaceFields(engineTypes, "EngineRunMap")?.fields ?? []),
            ...(interfaceFields(engineTypes, "EngineGetMap")?.fields ?? []),
            ...(interfaceFields(drag, "DragAndDropRun")?.fields ?? []),
            ...(interfaceFields(drag, "DragAndDropGet")?.fields ?? []),
        ];
        expect(keys).toEqual([
            "focus",
            "active-node-id",
            "part-attributes-by",
            "grab",
            "drop",
            "cancel-drag",
            "drag",
        ]);
        const rows = tableRowNames(mdx);
        for (const key of keys) {
            expect(rows.has(key), `engine key "${key}"`).toBe(true);
        }
        const members = interfaceMethods(engine, "QueryBuilderEngine");
        expect(members).toContain("adapter");
        for (const member of [
            ...members,
            "attach",
            "flush",
            "model",
            ...(interfaceFields(engineTypes, "Announcement")?.fields ?? []),
            ...(interfaceFields(drag, "DragState")?.fields ?? []),
        ]) {
            expect(rows.has(member), `api/engine.mdx: ${member}`).toBe(true);
        }
    });

    it("puts every field of the document's types on api/json-document.mdx", () => {
        const mdx = page("json-document");
        const rows = tableRowNames(mdx);
        const types = read(join(CORE_SRC, "document/query-types.ts"));
        for (const name of ["QueryDocument", "Group", "Rule"]) {
            const fields = interfaceFields(types, name)?.fields ?? [];
            expect(fields.length, name).toBeGreaterThan(0);
            for (const field of fields) {
                expect(rows.has(field), `${name}.${field}`).toBe(true);
            }
        }
        for (const name of [
            ...exportedNames(types),
            "querySchema",
            "validateQuery",
            "QueryBuilderValidationError",
        ]) {
            expect(mentions(mdx, name), `api/json-document.mdx: ${name}`).toBe(
                true,
            );
        }
    });

    it("puts every export of the formatter and parser subpaths on api/formats.mdx", () => {
        const mdx = page("formats");
        const subpaths = [
            "format/sql",
            "format/mongodb",
            "format/jsonlogic",
            "format/cel",
            "parse/sql",
            "parse/jsonlogic",
            "parse/mongodb",
        ];
        for (const subpath of subpaths) {
            const names = exportedNames(
                read(join(CORE_SRC, subpath, "index.ts")),
            );
            expect(
                names.some((name) => /^(format|parse)[A-Z]/.test(name)),
                `${subpath} exports its function`,
            ).toBe(true);
            for (const name of names) {
                expect(mentions(mdx, name), `${subpath}: ${name}`).toBe(true);
            }
            // the React package mirrors the subpath
            expect(
                read(join(REACT_SRC, subpath, "index.ts")),
                `packages/react/src/${subpath} re-exports the core's`,
            ).toContain(`export * from "@fragiola/query-builder/${subpath}"`);
        }
        for (const option of [
            ...(interfaceFields(
                read(join(CORE_SRC, "format/sql/format-sql.ts")),
                "FormatSqlOptions",
            )?.fields ?? []),
            ...(interfaceFields(
                read(join(CORE_SRC, "parse/sql/parse-sql.ts")),
                "ParseSqlOptions",
            )?.fields ?? []),
        ]) {
            expect(tableRowNames(mdx).has(option), `option ${option}`).toBe(
                true,
            );
        }
    });
});

describe("the examples", () => {
    it("links or embeds every example from a docs page", () => {
        const ids = readdirSync(EXAMPLES).filter(
            (name) =>
                !name.startsWith("_") &&
                statSync(join(EXAMPLES, name)).isDirectory(),
        );
        expect(ids.length).toBe(16);
        const pages = [...readPages(DOCS_DIR).values()];
        for (const id of ids) {
            expect(
                pages.some(
                    (mdx) =>
                        mdx.includes(`/examples/${id})`) ||
                        mdx.includes(`/examples/${id}"`) ||
                        mdx.includes(`<Example id="${id}"`),
                ),
                `example ${id} is linked or embedded`,
            ).toBe(true);
        }
    });
});
