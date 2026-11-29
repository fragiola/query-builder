import { defineConfig } from "tsdown";

export default defineConfig({
    // the root entry, and one entry per opt-in subpath (`@fragiola/query-builder/<subpath>`): the
    // root never imports a subpath's code (scripts/check-bundle.ts reads the built source maps)
    entry: {
        index: "src/index.ts",
        "command-descriptions": "src/command-descriptions/index.ts",
        "drag-and-drop": "src/features/drag-and-drop/index.ts",
        "format-sql": "src/format/sql/index.ts",
        "format-mongodb": "src/format/mongodb/index.ts",
        "format-jsonlogic": "src/format/jsonlogic/index.ts",
        "format-cel": "src/format/cel/index.ts",
        "parse-sql": "src/parse/sql/index.ts",
        "parse-jsonlogic": "src/parse/jsonlogic/index.ts",
        "parse-mongodb": "src/parse/mongodb/index.ts",
    },
    format: "esm",
    platform: "browser",
    dts: true,
    sourcemap: true,
    clean: true,
});
