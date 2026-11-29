# Query Builder

A headless, accessible query builder for the web, part of the [Fragiola](https://fragiola.com) ecosystem.
It lets users compose nested rule groups (field, operator, value, combinators) through a framework-free,
lightweight core (`@fragiola/query-builder`) with thin React, Vue and Angular adapters, and exports the
query to common formats.

- **Light and fast first**: the core has zero runtime dependencies and a size budget per entry
  (`size-budgets.json`, checked in CI); formatters, parsers and drag and drop are opt-in subpaths.
- **One model API**: the query is a JSON document behind a typed model; every change is a command
  through a bus (`run`, `can`, `check`, `get`, `is`), with JSON Schemas for AI tools and remote sync.
- **Headless**: no CSS, no controls, no text. The app renders its own inputs over the state the
  core exposes.

Not released yet. Rules for contributors and agents: [`AGENTS.md`](AGENTS.md).
