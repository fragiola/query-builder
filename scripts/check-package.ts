// Fails when a package cannot be published as it is. Run by `pnpm check:package`, after the
// packages built. From Calendar (fragiola/calendar, scripts/check-package.ts), itself from Dockable
// (fragiola/dockable), same author and licence. Each package is packed with pnpm, which applies
// `publishConfig` as the publish does, then:
//
// - its packed `exports` (from `publishConfig.exports`) are the repo's `exports` without the source
//   condition, and use only the `types`, `import` and `default` conditions, with targets in `dist`
//   that the tarball holds;
// - publint (strict) and attw (`esm-only` profile) pass on the tarball;
// - every package is the core or an adapter of `ADAPTERS` (React today; the Vue and Angular Epics
//   add theirs), and each adapter depends on the core at its exact version and passes its smoke
//   test: a scratch app outside the workspace that installs the adapter's tarball only (the core
//   tarball comes as its dependency), typechecks, builds and loads its dev server (`reactSmoke`: a
//   Vite + React app, its pins the React package's own devDependencies).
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
 * The version the smoke app installs of `name`: the adapter's own pin (its devDependencies, what
 * its tests run on). A pin missing from it fails.
 */
function smokeVersion(dir: string, name: string): string {
    const manifest = JSON.parse(
        readFileSync(join(root, "packages", dir, "package.json"), "utf8"),
    ) as { devDependencies?: Record<string, string> };
    const version = manifest.devDependencies?.[name];
    if (version === undefined) {
        throw new Error(`packages/${dir} does not pin ${name}`);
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
    const version = (name: string) => smokeVersion("react", name);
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
        const code = await fetchOk(`${base}${entryPath}`);
        const imports = servedImports(code);
        for (const path of imports) await fetchOk(`${base}${path}`);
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

/** Every adapter, one per package under packages/ but the core (`unlistedPackages` checks it). */
export const ADAPTERS: readonly AdapterCheck[] = [
    { dir: "react", framework: "react", smoke: reactSmoke },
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
