https://github.com/user-attachments/assets/8a130122-6e6a-4d12-b89a-0f536e91a5a1

# Query Builder

A headless, accessible query builder for the web, part of the [Fragiola](https://fragiola.com) ecosystem.
It lets users compose nested rule groups (field, operator, value, combinators) through a framework-free,
lightweight core (`@fragiola/query-builder`) with thin React, Vue and Angular adapters, and exports the
query to common formats.

- **Light and fast**: the core has zero runtime dependencies and is tree-shakeable; formatters,
  parsers and drag and drop are opt-in subpaths, so an app pays only for what it imports.
- **One model API**: the query is a JSON document behind a typed model; every change is a command
  through a bus (`run`, `can`, `check`, `get`, `is`), with JSON Schemas for AI tools and remote sync.
- **Headless**: no CSS, no controls, no text. The app renders its own inputs over the state the
  core exposes.

## Packages

| package | what it is |
| --- | --- |
| `@fragiola/query-builder` | the framework-free core: the query document, the model and its commands, the engine, the formatters and parsers, drag and drop |
| `@fragiola/query-builder-react` | composable React 19 primitives over the core |
| `@fragiola/query-builder-vue` | composable Vue 3.5 components over the core |
| `@fragiola/query-builder-angular` | standalone, zoneless Angular 22 directives over the core |

Documentation, guides and live examples: **<https://fragiola.com/query-builder>**. Releases go to
npm through Changesets and npm trusted publishing ([`docs/releasing.md`](docs/releasing.md)). Rules
for contributors and agents: [`AGENTS.md`](AGENTS.md).
