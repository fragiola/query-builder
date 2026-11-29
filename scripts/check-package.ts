// Fails when a package cannot be published as it is. Run by `pnpm check:package`, after the
// packages built. From Calendar (fragiola/calendar, scripts/check-package.ts), itself from Dockable
// (fragiola/dockable), same author and licence. Each package is packed with pnpm, which applies
// `publishConfig` as the publish does, then:
//
// - its packed `exports` (from `publishConfig.exports`) are the repo's `exports` without the source
//   condition, and use only the `types`, `import` and `default` conditions, with targets in `dist`
//   that the tarball holds;
// - publint (strict) and attw (`esm-only` profile) pass on the tarball;
// - every package is the core or an adapter of `ADAPTERS` (React, Vue and Angular), and each
//   adapter depends on the core at its exact version and passes its smoke test: a scratch app
//   outside the workspace that installs the adapter's tarball only (the core tarball comes as its
//   dependency), typechecks, builds and loads its dev server (`reactSmoke`: a
//   Vite + React app, its pins the React package's own devDependencies; `vueSmoke`: a Vite + Vue
//   app of single-file components checked by vue-tsc on TypeScript 6, its pins examples/vue's;
//   `angularSmoke`: a zoneless Vite + Angular app (@analogjs/vite-plugin-angular) of standalone
//   components checked by `ngc` with strict templates, its pins the Angular package's own).
import { execFileSync, spawn } from "node:child_process";
import {
    mkdirSync,
    mkdtempSync,
    readdirSync,
    readFileSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SOURCE_CONDITION } from "./source-condition.ts";

const root = join(import.meta.dirname, "..");

/** The only conditions a published `exports` may use: ESM, with its types. */
const PUBLISHED_CONDITIONS = ["types", "import", "default"];

/**
 * What is wrong with published `exports`: a condition other than `types`, `import` and `default`,
 * or a target outside `dist` or missing from the tarball (`files`, when given).
 */
export function exportProblems(
    exports: unknown,
    files?: ReadonlySet<string>,
    path = "exports",
): string[] {
    if (typeof exports === "string") {
        if (exports === "./package.json") return [];
        if (!exports.startsWith("./dist/")) {
            return [`${path}: "${exports}" is not in dist`];
        }
        return files && !files.has(exports)
            ? [`${path}: "${exports}" is not in the tarball`]
            : [];
    }
    if (exports === null || typeof exports !== "object") {
        return [`${path}: not a string or an object`];
    }
    return Object.entries(exports).flatMap(([key, value]) => [
        ...(key.startsWith(".") || PUBLISHED_CONDITIONS.includes(key)
            ? []
            : [`${path}: the "${key}" condition is published`]),
        ...exportProblems(value, files, `${path}["${key}"]`),
    ]);
}

/** `exports` without the source condition, at any depth (key order kept: it is the priority). */
export function withoutSource(exports: unknown): unknown {
    if (exports === null || typeof exports !== "object") return exports;
    return Object.fromEntries(
        Object.entries(exports)
            .filter(([key]) => key !== SOURCE_CONDITION)
            .map(([key, value]) => [key, withoutSource(value)]),
    );
}

/** Whether the published `exports` are the repo's `exports` without the source condition. */
export function publishedExportsProblems(
    exports: unknown,
    published: unknown,
): string[] {
    const expected = JSON.stringify(withoutSource(exports));
    const actual = JSON.stringify(published);
    return expected === actual
        ? []
        : [`published exports ${actual} are not the exports ${expected}`];
}

function run(command: string, args: string[], cwd = root): void {
    execFileSync(command, args, { cwd, stdio: "inherit" });
}

/** `pnpm pack` of `packages/<name>` into `dir`; returns the tarball's path. */
function pack(name: string, dir: string): string {
    const output = execFileSync(
        "pnpm",
        ["pack", "--pack-destination", dir, "--json"],
        { cwd: join(root, "packages", name), encoding: "utf8" },
    );
    return (JSON.parse(output) as { filename: string }).filename;
}

function lint(name: string, tarball: string): string[] {
    const manifest = JSON.parse(
        execFileSync("tar", ["-xOzf", tarball, "package/package.json"], {
            encoding: "utf8",
        }),
    ) as { name: string; exports?: unknown };
    const repo = JSON.parse(
        readFileSync(join(root, "packages", name, "package.json"), "utf8"),
    ) as { exports?: unknown };
    const files = new Set(
        execFileSync("tar", ["-tzf", tarball], { encoding: "utf8" })
            .split("\n")
            .filter((line) => line.startsWith("package/"))
            .map((line) => `./${line.slice("package/".length)}`),
    );
    run("pnpm", ["exec", "publint", tarball, "--strict"]);
    run("pnpm", ["exec", "attw", tarball, "--profile", "esm-only"]);
    return [
        ...exportProblems(manifest.exports, files),
        ...publishedExportsProblems(repo.exports, manifest.exports),
    ].map((problem) => `${manifest.name}: ${problem}`);
}

/** The frameworks an adapter is written for. */
export type Framework = "react" | "vue" | "angular";

/** What `check:package` checks of an adapter, besides what every package gets. */
export interface AdapterCheck {
    /** its directory, `packages/<dir>` */
    dir: string;
    framework: Framework;
    /**
     * Its smoke test, in an empty scratch directory outside the workspace: an app that installs
     * the adapter's tarball only (the core tarball comes as its dependency), typechecks, builds and
     * loads its dev server. Throws on any failure.
     */
    smoke: (
        app: string,
        tarballs: { core: string; adapter: string },
    ) => Promise<void>;
}

/**
 * The version the smoke app installs of `name`: the pin of `dir` (`packages/react`: the adapter's
 * devDependencies, what its tests run on; `examples/vue`: what a Vue app installs, the Vite plugin
 * of its components and vue-tsc's TypeScript 6 included). A pin missing from it fails.
 */
function smokeVersion(dir: string, name: string): string {
    const manifest = JSON.parse(
        readFileSync(join(root, dir, "package.json"), "utf8"),
    ) as {
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
    };
    const version =
        manifest.devDependencies?.[name] ?? manifest.dependencies?.[name];
    if (version === undefined) {
        throw new Error(`${dir} does not pin ${name}`);
    }
    return version;
}

// Everything from the React package, the core included: a React app installs that one only. A
// query builder with every primitive and part hook, drag and drop and a formatter from their
// entries, typed by the registry.
const REACT_SMOKE_MAIN = `import {
    createQueryBuilderModel,
    QueryBuilder,
    type QueryBuilderChild,
    useRuleField,
    useRuleOperator,
    useRuleValue,
} from "@fragiola/query-builder-react";
import { DropIndicator, dragAndDrop } from "@fragiola/query-builder-react/drag-and-drop";
import { formatSql } from "@fragiola/query-builder-react/format/sql";
import { parseSql } from "@fragiola/query-builder-react/parse/sql";
import { createRoot } from "react-dom/client";

type Types = { field: "name" | "age"; operator: string; combinator: "and" | "or" };

const fields = [
    { name: "name", datatype: "text", label: "Name" },
    { name: "age", datatype: "number", label: "Age" },
] as const;
const parsed = parseSql("name = 'Ada' AND age > 30");
const model = createQueryBuilderModel<Types>(
    {
        version: 1,
        query: { type: "group", combinator: "and", rules: [] },
    },
    { fields },
);
const features = [dragAndDrop()] as const;

function Field() {
    const { state, props, set } = useRuleField<Types>();
    return (
        <select {...props} aria-label="Field" value={state.field} onChange={(event) => set(event.target.value as Types["field"])}>
            {state.fields.map((name) => <option key={name}>{name}</option>)}
        </select>
    );
}

function Operator() {
    const { state, props, set } = useRuleOperator<Types>();
    return (
        <select {...props} aria-label="Operator" value={state.operator} onChange={(event) => set(event.target.value)}>
            {state.operators.map((name) => <option key={name}>{name}</option>)}
        </select>
    );
}

function Value() {
    const { state, props, set } = useRuleValue<Types>();
    return <input {...props} aria-label="Value" value={String(state.value)} onChange={(event) => set(event.target.value)} />;
}

function child(node: QueryBuilderChild) {
    return node.type === "group" ? (
        <Group nodeId={node.id} />
    ) : (
        <QueryBuilder.Rule nodeId={node.id}>
            <QueryBuilder.Handle aria-label="Move rule" />
            <Field />
            <Operator />
            <Value />
            <DropIndicator />
        </QueryBuilder.Rule>
    );
}

function Group(props: { nodeId?: string }) {
    return (
        <QueryBuilder.Group nodeId={props.nodeId} aria-label="Group" className={(state) => (state.not ? "not" : "")}>
            <QueryBuilder.Handle aria-label="Move group" />
            <QueryBuilder.Combinator render={(attributes, state) => <button {...attributes}>{state.combinator}</button>} />
            <QueryBuilder.Not>Not</QueryBuilder.Not>
            <QueryBuilder.Rules>{child}</QueryBuilder.Rules>
        </QueryBuilder.Group>
    );
}

const root = document.getElementById("root");
if (root) {
    createRoot(root).render(
        <QueryBuilder.Root<Types, typeof features> model={model} features={features} onAnnounce={(announcement) => console.log(announcement.kind)}>
            <Group />
            <output>{formatSql(model.get("query-json"), { fields }).sql}</output>
            <output>{parsed.issues.length}</output>
        </QueryBuilder.Root>,
    );
}
`;

/**
 * A scratch Vite + React app in \`dir\` that depends on the React tarball only: the core tarball is
 * installed as its dependency, never declared by the app. Its versions are the React package's
 * pins; Vite compiles the JSX itself.
 */
function writeReactSmokeApp(dir: string, core: string, react: string): void {
    const version = (name: string) => smokeVersion("packages/react", name);
    const manifest = {
        name: "query-builder-smoke",
        private: true,
        type: "module",
        dependencies: {
            "@fragiola/query-builder-react": `file:${react}`,
            react: version("react"),
            "react-dom": version("react-dom"),
        },
        devDependencies: {
            "@types/react": version("@types/react"),
            "@types/react-dom": version("@types/react-dom"),
            typescript: version("typescript"),
            vite: version("vite"),
        },
    };
    writeFileSync(
        join(dir, "package.json"),
        `${JSON.stringify(manifest, null, 4)}\n`,
    );
    // The React tarball depends on the core at its own version, which the registry does not have:
    // the packed core stands in for it. A file of its own also keeps the app out of any workspace.
    writeFileSync(
        join(dir, "pnpm-workspace.yaml"),
        `overrides:\n  "@fragiola/query-builder": "file:${core}"\n`,
    );
    writeFileSync(
        join(dir, "index.html"),
        `<!doctype html>\n<html lang="en">\n<body>\n<div id="root"></div>\n<script type="module" src="/src/main.tsx"></script>\n</body>\n</html>\n`,
    );
    // strict, with the published declarations checked too (no skipLibCheck)
    const tsconfig = {
        compilerOptions: {
            target: "ES2022",
            lib: ["ES2022", "DOM", "DOM.Iterable"],
            module: "ESNext",
            moduleResolution: "bundler",
            jsx: "react-jsx",
            strict: true,
            noUncheckedIndexedAccess: true,
            verbatimModuleSyntax: true,
            noEmit: true,
            types: [],
        },
        include: ["src"],
    };
    writeFileSync(
        join(dir, "tsconfig.json"),
        `${JSON.stringify(tsconfig, null, 4)}\n`,
    );
    mkdirSync(join(dir, "src"));
    writeFileSync(join(dir, "src/main.tsx"), REACT_SMOKE_MAIN);
}

function freePort(): Promise<number> {
    return new Promise((resolve, reject) => {
        const server = createServer();
        server.once("error", reject);
        server.listen(0, "127.0.0.1", () => {
            const address = server.address();
            const port =
                typeof address === "object" && address ? address.port : 0;
            server.close(() => resolve(port));
        });
    });
}

async function fetchOk(url: string): Promise<string> {
    const response = await fetch(url);
    const body = await response.text();
    if (!response.ok) {
        throw new Error(`${url}: ${response.status}\n${body.slice(0, 2000)}`);
    }
    return body;
}

/** The absolute imports of a module served by Vite (`/node_modules/.vite/deps/…`, `/@id/…`). */
export function servedImports(code: string): string[] {
    return [...code.matchAll(/(?:from|import)\s*["'](\/[^"']+)["']/g)].flatMap(
        ([, path]) => (path === undefined ? [] : [path]),
    );
}

/** Starts the app's dev server, loads its entry and every module it imports, then stops it. */
async function loadThroughDevServer(
    dir: string,
    entryPath: string,
): Promise<void> {
    const port = await freePort();
    const base = `http://127.0.0.1:${port}`;
    const server = spawn(
        process.execPath,
        [
            join(dir, "node_modules/vite/bin/vite.js"),
            "--host",
            "127.0.0.1",
            "--port",
            String(port),
            "--strictPort",
        ],
        { cwd: dir, stdio: "inherit" },
    );
    const exited = new Promise<void>((resolve) => {
        server.once("exit", () => resolve());
    });
    try {
        const deadline = Date.now() + 30_000;
        for (;;) {
            try {
                await fetchOk(`${base}/`);
                break;
            } catch (error) {
                if (Date.now() > deadline) throw error;
                await new Promise((resolve) => setTimeout(resolve, 250));
            }
        }
        // the entry and the app's own modules it reaches (`/src/app.vue`), each import loaded
        const seen = new Set<string>([entryPath]);
        const queue = [entryPath];
        const imports: string[] = [];
        for (
            let path = queue.shift();
            path !== undefined;
            path = queue.shift()
        ) {
            const code = await fetchOk(`${base}${path}`);
            for (const imported of servedImports(code)) {
                if (seen.has(imported)) continue;
                seen.add(imported);
                imports.push(imported);
                if (imported.startsWith("/src/")) queue.push(imported);
                else await fetchOk(`${base}${imported}`);
            }
        }
        if (!imports.some((path) => path.includes("@fragiola"))) {
            throw new Error(
                `the dev server's entry imports no package (${entryPath}): ${imports.join(", ")}`,
            );
        }
        console.log(
            `check-package: the dev server loads the entry (${imports.length} imports)`,
        );
    } finally {
        // the app's directory is removed next: the server must be gone first
        server.kill();
        await exited;
    }
}

/**
 * The React smoke test: the scratch Vite + React app installs the React tarball, typechecks,
 * builds and loads its dev server.
 */
async function reactSmoke(
    app: string,
    tarballs: { core: string; adapter: string },
): Promise<void> {
    writeReactSmokeApp(app, tarballs.core, tarballs.adapter);
    run("pnpm", ["install", "--no-frozen-lockfile"], app);
    run("pnpm", ["exec", "tsc", "--noEmit"], app);
    run("pnpm", ["exec", "vite", "build"], app);
    await loadThroughDevServer(app, "/src/main.tsx");
}

// Everything from the Vue package, the core included: a Vue app installs that one only. A query
// builder in single-file components, so that vue-tsc checks the templates against the published
// types: every primitive with its slots (`#render`, `v-slot="{ child }"`, the combinator's state),
// `@announce`, the composables typed by the registry, drag and drop and a formatter from their
// entries.
const VUE_SMOKE_MAIN = `import { createApp } from "vue";
import App from "./app.vue";

createApp(App).mount("#root");
`;

const VUE_SMOKE_TYPES = `export type Types = { field: "name" | "age"; operator: string; combinator: "and" | "or" };
`;

const VUE_SMOKE_RULE = `<script setup lang="ts">
import { QueryBuilder, useRuleField, useRuleOperator, useRuleValue } from "@fragiola/query-builder-vue";
import { DropIndicator } from "@fragiola/query-builder-vue/drag-and-drop";
import type { Types } from "./types";

defineProps<{ nodeId: string }>();
const field = useRuleField<Types>();
const operator = useRuleOperator<Types>();
const value = useRuleValue<Types>();
</script>

<template>
    <QueryBuilder.Rule :node-id="nodeId">
        <QueryBuilder.Handle aria-label="Move rule" />
        <select v-bind="field.props.value" aria-label="Field" :value="field.state.value.field"
            @change="field.set(($event.target as HTMLSelectElement).value as Types['field'])">
            <option v-for="name in field.state.value.fields" :key="name">{{ name }}</option>
        </select>
        <select v-bind="operator.props.value" aria-label="Operator" :value="operator.state.value.operator"
            @change="operator.set(($event.target as HTMLSelectElement).value)">
            <option v-for="name in operator.state.value.operators" :key="name">{{ name }}</option>
        </select>
        <input v-bind="value.props.value" aria-label="Value" :value="String(value.state.value.value)"
            @input="value.set(($event.target as HTMLInputElement).value)" />
        <DropIndicator />
    </QueryBuilder.Rule>
</template>
`;

const VUE_SMOKE_GROUP = `<script setup lang="ts">
import { QueryBuilder } from "@fragiola/query-builder-vue";
import AppRule from "./app-rule.vue";

defineOptions({ name: "AppGroup" });
defineProps<{ nodeId?: string }>();
// the items' attributes: one object, so a render of the group renders no item again
const ITEM = { class: "item" };
</script>

<template>
    <QueryBuilder.Group :node-id="nodeId" aria-label="Group">
        <template #render="{ props, state, children }">
            <fieldset v-bind="props" :data-level="state.level"><component :is="children" /></fieldset>
        </template>
        <QueryBuilder.Handle aria-label="Move group" />
        <QueryBuilder.Combinator v-slot="{ combinator }">{{ combinator }}</QueryBuilder.Combinator>
        <QueryBuilder.Not>Not</QueryBuilder.Not>
        <QueryBuilder.Rules v-slot="{ child }" :item="ITEM">
            <AppGroup v-if="child.type === 'group'" :node-id="child.id" />
            <AppRule v-else :node-id="child.id" />
        </QueryBuilder.Rules>
    </QueryBuilder.Group>
</template>
`;

const VUE_SMOKE_APP = `<script setup lang="ts">
import { type Announcement, createQueryBuilderModel, QueryBuilder } from "@fragiola/query-builder-vue";
import { dragAndDrop } from "@fragiola/query-builder-vue/drag-and-drop";
import { formatSql } from "@fragiola/query-builder-vue/format/sql";
import { parseSql } from "@fragiola/query-builder-vue/parse/sql";
import AppGroup from "./app-group.vue";
import type { Types } from "./types";

const fields = [
    { name: "name", datatype: "text", label: "Name" },
    { name: "age", datatype: "number", label: "Age" },
] as const;
const parsed = parseSql("name = 'Ada' AND age > 30");
const model = createQueryBuilderModel<Types>(
    { version: 1, query: { type: "group", combinator: "and", rules: [] } },
    { fields },
);
const features = [dragAndDrop()];

function onAnnounce(announcement: Announcement) {
    console.log(announcement.kind);
}
</script>

<template>
    <QueryBuilder.Root :model="model" :features="features" @announce="onAnnounce">
        <AppGroup />
        <output>{{ formatSql(model.get("query-json"), { fields }).sql }}</output>
        <output>{{ parsed.issues.length }}</output>
    </QueryBuilder.Root>
</template>
`;

const VUE_SMOKE_SHIM = `declare module "*.vue" {
    import type { DefineComponent } from "vue";
    const component: DefineComponent;
    export default component;
}
`;

/**
 * A scratch Vite + Vue app in \`dir\` that depends on the Vue tarball only (the core tarball
 * stands in for its dependency). vue-tsc runs on TypeScript 6 (it does not run on TypeScript 7
 * yet), its versions examples/vue's (\`@vitejs/plugin-vue\` included), with the published
 * declarations checked too (no skipLibCheck).
 */
function writeVueSmokeApp(dir: string, core: string, vue: string): void {
    const version = (name: string) => smokeVersion("examples/vue", name);
    const manifest = {
        name: "query-builder-smoke-vue",
        private: true,
        type: "module",
        dependencies: {
            "@fragiola/query-builder-vue": `file:${vue}`,
            vue: version("vue"),
        },
        devDependencies: {
            "@vitejs/plugin-vue": version("@vitejs/plugin-vue"),
            typescript: version("typescript"),
            vite: version("vite"),
            "vue-tsc": version("vue-tsc"),
        },
    };
    writeFileSync(
        join(dir, "package.json"),
        `${JSON.stringify(manifest, null, 4)}\n`,
    );
    writeFileSync(
        join(dir, "pnpm-workspace.yaml"),
        `overrides:\n  "@fragiola/query-builder": "file:${core}"\n`,
    );
    writeFileSync(
        join(dir, "vite.config.js"),
        `import vue from "@vitejs/plugin-vue";\nimport { defineConfig } from "vite";\n\nexport default defineConfig({ plugins: [vue()] });\n`,
    );
    writeFileSync(
        join(dir, "index.html"),
        `<!doctype html>\n<html lang="en">\n<body>\n<div id="root"></div>\n<script type="module" src="/src/main.ts"></script>\n</body>\n</html>\n`,
    );
    const tsconfig = {
        compilerOptions: {
            target: "ES2022",
            lib: ["ES2022", "DOM", "DOM.Iterable"],
            module: "ESNext",
            moduleResolution: "bundler",
            jsx: "preserve",
            strict: true,
            noUncheckedIndexedAccess: true,
            verbatimModuleSyntax: true,
            noEmit: true,
            types: [],
        },
        include: ["src/**/*.ts", "src/**/*.vue"],
    };
    writeFileSync(
        join(dir, "tsconfig.json"),
        `${JSON.stringify(tsconfig, null, 4)}\n`,
    );
    mkdirSync(join(dir, "src"));
    writeFileSync(join(dir, "src/main.ts"), VUE_SMOKE_MAIN);
    writeFileSync(join(dir, "src/types.ts"), VUE_SMOKE_TYPES);
    writeFileSync(join(dir, "src/app.vue"), VUE_SMOKE_APP);
    writeFileSync(join(dir, "src/app-group.vue"), VUE_SMOKE_GROUP);
    writeFileSync(join(dir, "src/app-rule.vue"), VUE_SMOKE_RULE);
    writeFileSync(join(dir, "src/shims.d.ts"), VUE_SMOKE_SHIM);
}

/**
 * The Vue smoke test: the scratch Vite + Vue app installs the Vue tarball, typechecks its
 * templates (vue-tsc), builds and loads its dev server.
 */
async function vueSmoke(
    app: string,
    tarballs: { core: string; adapter: string },
): Promise<void> {
    writeVueSmokeApp(app, tarballs.core, tarballs.adapter);
    run("pnpm", ["install", "--no-frozen-lockfile"], app);
    run("pnpm", ["exec", "vue-tsc", "--noEmit"], app);
    run("pnpm", ["exec", "vite", "build"], app);
    await loadThroughDevServer(app, "/src/main.ts");
}

// Everything from the Angular package, the core included: an Angular app installs that one only.
// Standalone OnPush components, bootstrapped zoneless: every directive (`QUERY_BUILDER`) on the
// app's own elements, the typed template contexts (`*queryBuilderChild="let child"`,
// `*queryBuilderDropIndicator="let drop"`), the state through `exportAs`, `(announce)`, the
// injection functions typed by the registry, drag and drop and a formatter from their entries.
// \`ngc\` checks the templates strictly against the published declarations.
const ANGULAR_SMOKE_MAIN = `import {
    ChangeDetectionStrategy,
    Component,
    input,
    provideZonelessChangeDetection,
} from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import {
    type Announcement,
    createQueryBuilderModel,
    injectQueryBuilder,
    injectRuleValue,
    QUERY_BUILDER,
} from "@fragiola/query-builder-angular";
import { DropIndicator, dragAndDrop } from "@fragiola/query-builder-angular/drag-and-drop";
import { formatSql } from "@fragiola/query-builder-angular/format/sql";
import { parseSql } from "@fragiola/query-builder-angular/parse/sql";

type Types = { field: "name" | "age"; operator: string; combinator: "and" | "or" };

const fields = [
    { name: "name", datatype: "text", label: "Name" },
    { name: "age", datatype: "number", label: "Age" },
] as const;

@Component({
    selector: "app-value",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER],
    template: \`<input queryBuilderValue aria-label="Value" [value]="text()" (input)="value.set($any($event.target).value)" />\`,
})
class Value {
    readonly value = injectRuleValue();
    text(): string {
        return String(this.value.state().value ?? "");
    }
}

@Component({
    selector: "app-rule",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER, DropIndicator, Value],
    template: \`
        <div [queryBuilderRule]="nodeId()">
            <button queryBuilderHandle aria-label="Move rule"></button>
            <select queryBuilderField #field="queryBuilderField" aria-label="Field" (change)="field.set($any($event.target).value)">
                @for (name of field.state().fields; track name) {
                    <option [value]="name" [selected]="name === field.state().field">{{ name }}</option>
                }
            </select>
            <select queryBuilderOperator #operator="queryBuilderOperator" aria-label="Operator" (change)="operator.set($any($event.target).value)">
                @for (name of operator.state().operators; track name) {
                    <option [value]="name">{{ name }}</option>
                }
            </select>
            <app-value />
            <div *queryBuilderDropIndicator="let drop" [class.copy]="drop.copy"></div>
        </div>
    \`,
})
class Rule {
    readonly nodeId = input.required<string>();
}

@Component({
    selector: "app-group",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER, Rule],
    template: \`
        <fieldset [queryBuilderGroup]="nodeId()" #group="queryBuilderGroup" aria-label="Group" [attr.data-level]="group.state().level">
            <button queryBuilderHandle aria-label="Move group"></button>
            <button queryBuilderCombinator #c="queryBuilderCombinator">{{ c.state().combinator }}</button>
            <button queryBuilderNot>Not</button>
            <button type="button" (click)="add()">Add rule</button>
            <div queryBuilderRules>
                <div *queryBuilderChild="let child" [queryBuilderItem]="child">
                    @if (child.type === "group") {
                        <app-group [nodeId]="child.id" />
                    } @else {
                        <app-rule [nodeId]="child.id" />
                    }
                </div>
            </div>
        </fieldset>
    \`,
})
class Group {
    readonly nodeId = input<string>();
    private readonly qb = injectQueryBuilder<Types>();
    add(): void {
        const model = this.qb.model();
        model.run("rule.add", { groupId: this.nodeId() ?? model.get("query").id });
    }
}

@Component({
    selector: "app-root",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER, Group],
    template: \`
        <div [queryBuilderRoot]="model" [features]="features" (announce)="announced($event)">
            <app-group />
            <output>{{ sql() }}</output>
            <output>{{ parsed.issues.length }}</output>
        </div>
    \`,
})
class App {
    readonly parsed = parseSql("name = 'Ada' AND age > 30");
    readonly model = createQueryBuilderModel<Types>(
        { version: 1, query: { type: "group", combinator: "and", rules: [] } },
        { fields },
    );
    readonly features = [dragAndDrop()];
    sql(): string {
        return formatSql(this.model.get("query-json"), { fields }).sql;
    }
    announced(announcement: Announcement): void {
        console.log(announcement.kind);
    }
}

bootstrapApplication(App, {
    providers: [provideZonelessChangeDetection()],
}).catch((error: unknown) => console.error(error));
`;

/**
 * A scratch Vite + Angular app in `dir` (@analogjs/vite-plugin-angular) that depends on the Angular
 * tarball only (the core tarball comes as its dependency), on the Angular tools and TypeScript 6.0
 * (the Angular package's own pins, what its tests and build run on).
 */
function writeAngularSmokeApp(
    dir: string,
    core: string,
    angular: string,
): void {
    const version = (name: string) => smokeVersion("packages/angular", name);
    const manifest = {
        name: "query-builder-smoke-angular",
        private: true,
        type: "module",
        dependencies: {
            "@angular/common": version("@angular/common"),
            "@angular/compiler": version("@angular/compiler"),
            "@angular/core": version("@angular/core"),
            "@angular/platform-browser": version("@angular/platform-browser"),
            "@fragiola/query-builder-angular": `file:${angular}`,
            rxjs: version("rxjs"),
        },
        devDependencies: {
            "@analogjs/vite-plugin-angular": version(
                "@analogjs/vite-plugin-angular",
            ),
            "@angular/build": version("@angular/build"),
            "@angular/compiler-cli": version("@angular/compiler-cli"),
            typescript: version("typescript"),
            vite: version("vite"),
        },
    };
    writeFileSync(
        join(dir, "package.json"),
        `${JSON.stringify(manifest, null, 4)}\n`,
    );
    // the core tarball for the version the Angular tarball pins; the Analog plugin's TypeScript is
    // the app's (6.0), and @angular/build's native helpers keep their prebuilt binaries
    writeFileSync(
        join(dir, "pnpm-workspace.yaml"),
        [
            "overrides:",
            `  "@fragiola/query-builder": "file:${core}"`,
            "packageExtensions:",
            '  "@analogjs/vite-plugin-angular":',
            "    peerDependencies:",
            '      typescript: "*"',
            "allowBuilds:",
            "  esbuild: true",
            '  "@parcel/watcher": false',
            "  lmdb: false",
            "  msgpackr-extract: false",
            "",
        ].join("\n"),
    );
    writeFileSync(
        join(dir, "vite.config.js"),
        `import angular from "@analogjs/vite-plugin-angular";\nimport { defineConfig } from "vite";\n\nexport default defineConfig({ plugins: [angular({ tsconfig: "tsconfig.json" })] });\n`,
    );
    writeFileSync(
        join(dir, "index.html"),
        `<!doctype html>\n<html lang="en">\n<body>\n<app-root></app-root>\n<script type="module" src="/src/main.ts"></script>\n</body>\n</html>\n`,
    );
    // strict, strict templates, with the published declarations checked too (no skipLibCheck)
    const tsconfig = {
        compilerOptions: {
            target: "ES2022",
            lib: ["ES2022", "DOM", "DOM.Iterable"],
            module: "ESNext",
            moduleResolution: "bundler",
            strict: true,
            noUncheckedIndexedAccess: true,
            verbatimModuleSyntax: true,
            useDefineForClassFields: false,
            types: [],
        },
        angularCompilerOptions: {
            strictTemplates: true,
            strictInjectionParameters: true,
            strictInputAccessModifiers: true,
        },
        include: ["src"],
    };
    writeFileSync(
        join(dir, "tsconfig.json"),
        `${JSON.stringify(tsconfig, null, 4)}\n`,
    );
    mkdirSync(join(dir, "src"));
    writeFileSync(join(dir, "src/main.ts"), ANGULAR_SMOKE_MAIN);
}

/**
 * The Angular smoke test: the scratch zoneless Vite + Angular app installs the Angular tarball,
 * typechecks (ngc, strict templates), builds and loads its dev server.
 */
async function angularSmoke(
    app: string,
    tarballs: { core: string; adapter: string },
): Promise<void> {
    writeAngularSmokeApp(app, tarballs.core, tarballs.adapter);
    run("pnpm", ["install", "--no-frozen-lockfile"], app);
    run("pnpm", ["exec", "ngc", "-p", "tsconfig.json", "--noEmit"], app);
    run("pnpm", ["exec", "vite", "build"], app);
    await loadThroughDevServer(app, "/src/main.ts");
}

/** Every adapter, one per package under packages/ but the core (`unlistedPackages` checks it). */
export const ADAPTERS: readonly AdapterCheck[] = [
    { dir: "react", framework: "react", smoke: reactSmoke },
    { dir: "vue", framework: "vue", smoke: vueSmoke },
    { dir: "angular", framework: "angular", smoke: angularSmoke },
];

/** The packages/ directories that are neither the core nor an adapter of `adapters`. */
export function unlistedPackages(
    dirs: readonly string[],
    adapters: readonly Pick<AdapterCheck, "dir">[] = ADAPTERS,
): string[] {
    return dirs.filter(
        (dir) =>
            dir !== "core" && !adapters.some((adapter) => adapter.dir === dir),
    );
}

/**
 * Why an adapter's packed manifest does not pin the core at its exact version, or nothing: one
 * core per page, whatever the adapters a page loads.
 */
export function corePinProblem(
    adapter: { name: string; dependencies?: Record<string, string> },
    coreVersion: string,
): string | undefined {
    const pinned = adapter.dependencies?.["@fragiola/query-builder"];
    return pinned === coreVersion
        ? undefined
        : `${adapter.name} depends on the core at "${pinned}", not at ${coreVersion}`;
}

/** A tarball's `package.json`. */
function packedManifest(tarball: string): {
    name: string;
    version: string;
    dependencies?: Record<string, string>;
} {
    return JSON.parse(
        execFileSync("tar", ["-xOzf", tarball, "package/package.json"], {
            encoding: "utf8",
        }),
    );
}

async function main(): Promise<void> {
    const packs = mkdtempSync(join(tmpdir(), "query-builder-pack-"));
    const apps: string[] = [];
    try {
        const names = readdirSync(join(root, "packages"));
        const unlisted = unlistedPackages(names);
        if (unlisted.length > 0) {
            throw new Error(
                `packages/${unlisted.join(", packages/")}: not the core and not in ADAPTERS (scripts/check-package.ts)`,
            );
        }
        const tarballs = new Map(
            names.map((name) => [name, pack(name, packs)]),
        );
        const problems = [...tarballs].flatMap(([name, tarball]) =>
            lint(name, tarball),
        );
        if (problems.length > 0) {
            throw new Error(
                `The packed exports are wrong:\n${problems.join("\n")}`,
            );
        }
        const core = tarballs.get("core");
        if (core === undefined) throw new Error("packages/core is expected");
        const coreVersion = packedManifest(core).version;
        for (const adapter of ADAPTERS) {
            const tarball = tarballs.get(adapter.dir);
            if (tarball === undefined) {
                throw new Error(`packages/${adapter.dir} is expected`);
            }
            const problem = corePinProblem(
                packedManifest(tarball),
                coreVersion,
            );
            if (problem) throw new Error(problem);
            const app = mkdtempSync(
                join(tmpdir(), `query-builder-smoke-${adapter.dir}-`),
            );
            apps.push(app);
            await adapter.smoke(app, { core, adapter: tarball });
            console.log(`check-package: ${adapter.dir}: the smoke app passes`);
        }
        console.log("check-package: every package can be published");
    } finally {
        for (const dir of [packs, ...apps]) {
            rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
        }
    }
}

// only when run, not when a test imports it
if (import.meta.main) {
    await main();
}
