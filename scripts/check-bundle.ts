// The bundle guard (guidelines architecture/size-and-performance.md, "pay for what you use"): an
// app that imports one entry carries no code of another subpath. For every built entry of the core
// (`packages/core/dist/<entry>.js`), the sources its source maps name, through every chunk it
// imports, must stay out of every other subpath's folders: the root carries no formatter, parser
// or feature; a formatter carries no other formatter, no parser and no feature. A formatter or a
// parser runs on a server with no model, so it carries no model code: of the root's sources, only
// the pure modules of `PURE` (the joined multi-value split the model shares). Source maps, as
// Tree's guard reads them (its core names every feature's keys, so string markers would match).
// Run by `pnpm build`, after the packages built; `site/tests/check-bundle.test.ts` plants imports.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { closureOf } from "./size-report.ts";

const root = join(import.meta.dirname, "..");

/** A subpath entry of the core: its built file and the source folders that are its own. */
export interface Subpath {
    /** the built entry, relative to `dist` (`format-sql.js`) */
    readonly entry: string;
    /** its source folders, relative to the package (`src/format/sql/`) */
    readonly folders: readonly string[];
    /** a format or a parser: of the root's sources, it may carry only the `PURE` ones */
    readonly pure?: boolean;
}

/** The root's sources a formatter or a parser may carry: pure helpers, no model code. */
export const PURE: readonly string[] = ["src/document/split-values.ts"];

/** The core's subpath entries (none built yet is fine: a missing entry is skipped). */
export const SUBPATHS: readonly Subpath[] = [
    {
        entry: "command-descriptions.js",
        folders: ["src/command-descriptions/"],
    },
    {
        entry: "drag-and-drop.js",
        folders: ["src/features/drag-and-drop/"],
    },
    {
        entry: "format-sql.js",
        folders: ["src/format/sql/", "src/format/shared/"],
        pure: true,
    },
    {
        entry: "format-mongodb.js",
        folders: ["src/format/mongodb/", "src/format/shared/"],
        pure: true,
    },
    {
        entry: "format-jsonlogic.js",
        folders: ["src/format/jsonlogic/", "src/format/shared/"],
        pure: true,
    },
    {
        entry: "format-cel.js",
        folders: ["src/format/cel/", "src/format/shared/"],
        pure: true,
    },
    {
        entry: "parse-sql.js",
        folders: ["src/parse/sql/", "src/parse/shared/"],
        pure: true,
    },
    {
        entry: "parse-jsonlogic.js",
        folders: ["src/parse/jsonlogic/", "src/parse/shared/"],
        pure: true,
    },
    {
        entry: "parse-mongodb.js",
        folders: ["src/parse/mongodb/", "src/parse/shared/"],
        pure: true,
    },
];

/** The root entry: its folders are none, so every subpath's are forbidden. */
const ROOT: Subpath = { entry: "index.js", folders: [] };

/** The sources a built file's source map names, relative to the package (`src/model/x.ts`). */
export function sourcesOf(file: string, packageDir: string): string[] {
    const map = `${file}.map`;
    if (!existsSync(map)) return [];
    const { sources = [] } = JSON.parse(readFileSync(map, "utf8")) as {
        sources?: string[];
    };
    return sources.map((source) =>
        relative(packageDir, join(dirname(file), source)).replaceAll("\\", "/"),
    );
}

/** What is wrong with one entry: each source of another subpath's folders it carries. */
export function entryProblems(
    subpath: Subpath,
    subpaths: readonly Subpath[],
    packageDir: string,
): string[] {
    const dist = join(packageDir, "dist");
    const entry = join(dist, subpath.entry);
    if (!existsSync(entry)) return [];
    const forbidden = subpaths
        .flatMap((other) => other.folders)
        .filter((folder) => !subpath.folders.includes(folder));
    const sources = new Set(
        closureOf(entry).flatMap((file) => sourcesOf(file, packageDir)),
    );
    // every subpath's own folders: what is in none of them is the root's
    const subpathFolders = subpaths.flatMap((other) => other.folders);
    return [...sources]
        .filter(
            (source) =>
                forbidden.some((folder) => source.startsWith(folder)) ||
                (subpath.pure &&
                    source.startsWith("src/") &&
                    !PURE.includes(source) &&
                    !subpathFolders.some((folder) =>
                        source.startsWith(folder),
                    )),
        )
        .map((source) => `${subpath.entry} carries ${source}`);
}

/** Every problem of a package's built entries: the root's and each subpath's. */
export function bundleProblems(
    packageDir: string,
    subpaths: readonly Subpath[] = SUBPATHS,
): string[] {
    if (!existsSync(join(packageDir, "dist", ROOT.entry))) {
        return [`${ROOT.entry} is not built`];
    }
    return [ROOT, ...subpaths].flatMap((subpath) =>
        entryProblems(subpath, subpaths, packageDir),
    );
}

function main(): void {
    const problems = bundleProblems(join(root, "packages", "core"));
    if (problems.length > 0) {
        console.error(
            `The bundle guard failed: an entry carries another subpath's code:\n${problems.join("\n")}`,
        );
        process.exit(1);
    }
    console.log(
        "check-bundle: the root and every subpath carry only their own code",
    );
}

// only when run, not when a test imports it
if (import.meta.main) {
    main();
}
