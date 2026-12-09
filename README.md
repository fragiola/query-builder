<div align="center" id="top">
  <img src=".github/assets/cover.png" width="900" alt="Query Builder" />

  <a href="https://fragiola.com/query-builder/examples">Demo</a> &#xa0; | &#xa0; <a href="https://fragiola.com/query-builder/docs/getting-started/introduction">Docs</a> &#xa0; | &#xa0; <a href="https://www.npmjs.com/package/@fragiola/query-builder">npm</a>
</div>

<div align="center">
  <h1>Query Builder</h1>
  <h3>A query builder for React, Vue and Angular: all the behaviour, none of the looks.</h3>
</div>

<p align="center">
  <a href="https://github.com/fragiola/query-builder/fork" target="_blank">
    <img src="https://img.shields.io/github/forks/fragiola/query-builder?" alt="Badge showing the total of project forks"/>
  </a>

  <a href="https://github.com/fragiola/query-builder/stargazers" target="_blank">
    <img src="https://img.shields.io/github/stars/fragiola/query-builder?" alt="Badge showing the total of project stars"/>
  </a>

  <a href="https://github.com/fragiola/query-builder/commits/main" target="_blank">
    <img src="https://img.shields.io/github/commit-activity/m/fragiola/query-builder?" alt="Badge showing average commit frequency per month"/>
  </a>

  <a href="https://github.com/fragiola/query-builder/commits/main" target="_blank">
    <img src="https://img.shields.io/github/last-commit/fragiola/query-builder?" alt="Badge showing when the last commit was made"/>
  </a>

  <a href="https://github.com/fragiola/query-builder/issues" target="_blank">
    <img src="https://img.shields.io/github/issues/fragiola/query-builder?" alt="Badge showing the total of project issues"/>
  </a>

  <a href="https://github.com/fragiola/query-builder/pulls" target="_blank">
    <img src="https://img.shields.io/github/issues-pr/fragiola/query-builder?" alt="Badge showing the total of project pull-requests"/>
  </a>

  <a href="https://www.npmjs.com/package/@fragiola/query-builder" target="_blank">
    <img src="https://img.shields.io/npm/v/@fragiola/query-builder?color=cb3837" alt="Badge showing the published package version"/>
  </a>

  <a href="https://www.npmjs.com/package/@fragiola/query-builder" target="_blank">
    <img src="https://img.shields.io/npm/dm/@fragiola/query-builder?color=cb3837" alt="Badge showing the package downloads per month"/>
  </a>

  <a href="https://github.com/fragiola/query-builder/blob/main/LICENSE" target="_blank">
    <img src="https://img.shields.io/github/license/fragiola/query-builder?color=f85149" alt="Badge showing project license type"/>
  </a>
</p>

<p align="center">
  <a href="#dart-about">About</a> &#xa0; | &#xa0;
  <a href="#sparkles-features">Features</a> &#xa0; | &#xa0;
  <a href="#package-packages">Packages</a> &#xa0; | &#xa0;
  <a href="#inbox_tray-installation">Installation</a> &#xa0; | &#xa0;
  <a href="#wrench-usage">Usage</a> &#xa0; | &#xa0;
  <a href="https://fragiola.com/query-builder/docs/getting-started/introduction">Docs</a> &#xa0; | &#xa0;
  <a href="#hammer_and_wrench-development">Development</a> &#xa0; | &#xa0;
  <a href="#memo-license">License</a>
</p>

## :dart: About ##

Admin panels, reports, segment builders and search screens all need the same thing: a way for people to compose filters (this field, this operator, this value, joined by AND or OR) and hand them safely to a database. **Most query builders ship that behaviour glued to their own inputs, selects and CSS, and bending them to your design system costs more than the builder itself.** 😩

**Query Builder is a headless, accessible query builder, part of the [Fragiola](https://fragiola.com) ecosystem.** It lets users compose nested rule groups (field, operator, value, combinators) through a framework-free, lightweight core with thin React, Vue and Angular adapters, and exports the query to common formats. No CSS, no controls, no text: your app renders its own inputs over the state the core exposes. 🎨

**The query is a JSON document behind a typed model; every change is a command through a bus** (`run`, `can`, `check`, `get`, `is`), with JSON Schemas for AI tools and remote sync. Your app, a server or an AI assistant can drive the same builder. 🤖

&#xa0;

https://github.com/user-attachments/assets/8a130122-6e6a-4d12-b89a-0f536e91a5a1

## :sparkles: Features ##

- :evergreen_tree: **Nested groups**: groups of rules and groups joined by AND or OR, each negated with NOT, as deep as you allow.

- :control_knobs: **Your controls**: part hooks wire your own inputs and selects to each rule's field, operator, value and value source.

- :card_file_box: **Datatypes**: text, number, boolean, date and select fields, with their operators, defaults and editors inferred.

- :keyboard: **Keyboard**: one tab stop for the whole structure, the arrows across it, keyboard moves and the focus after each edit.

- :point_up_2: **Drag and drop**: rules and groups moved by pointer or keyboard, each drop one command.

- :white_check_mark: **Validation as data**: your validators return reasons, shown as `data-invalid` and `aria-invalid`, never a block.

- :lock: **Safe SQL**: parameterized by default in five dialects, identifiers quoted per dialect, only your fields written.

- :arrows_counterclockwise: **Formats and parsers**: SQL, MongoDB, JsonLogic and CEL out, and SQL, JsonLogic and MongoDB back into a document.

- :jigsaw: **A typed JSON model**: load it, save it, and veto or rewrite every command with middleware.

- :feather: **Light and fast**: zero runtime dependencies, tree-shakeable, with formatters, parsers and drag and drop on opt-in subpaths.

## :package: Packages ##

| Package | Description | Version |
| --- | --- | --- |
| [`@fragiola/query-builder`](packages/core) | Framework-free core: the query document, the model and its commands, the engine, the formatters and parsers, drag and drop. | <img src="https://img.shields.io/npm/v/@fragiola/query-builder?color=cb3837" alt="@fragiola/query-builder version"/> |
| [`@fragiola/query-builder-react`](packages/react) | Composable React 19 primitives and part hooks over the core. | <img src="https://img.shields.io/npm/v/@fragiola/query-builder-react?color=cb3837" alt="@fragiola/query-builder-react version"/> |
| [`@fragiola/query-builder-vue`](packages/vue) | Composable Vue 3.5 components and composables over the core. | <img src="https://img.shields.io/npm/v/@fragiola/query-builder-vue?color=cb3837" alt="@fragiola/query-builder-vue version"/> |
| [`@fragiola/query-builder-angular`](packages/angular) | Standalone, zoneless Angular 22 directives and injection functions over the core. | <img src="https://img.shields.io/npm/v/@fragiola/query-builder-angular?color=cb3837" alt="@fragiola/query-builder-angular version"/> |

## :inbox_tray: Installation ##

An app installs one package, the one for its framework: it brings the whole core with it.

```bash
# React
$ pnpm add @fragiola/query-builder-react

# Vue
$ pnpm add @fragiola/query-builder-vue

# Angular
$ pnpm add @fragiola/query-builder-angular
```

Code that renders nothing (a server writing SQL from a stored query, a script, a test) can use the core alone: `pnpm add @fragiola/query-builder`.

* Peer dependencies: `react` and `react-dom` ^19, `vue` ^3.5, or `@angular/core` ^22 (zoneless);
* Every package is ESM only, with no other runtime dependency;
* Formatters, parsers and drag and drop are opt-in subpaths (`/format/sql`, `/format/mongodb`, `/format/jsonlogic`, `/format/cel`, `/parse/sql`, `/parse/jsonlogic`, `/parse/mongodb`, `/drag-and-drop`), so an app pays only for what it imports.

## :wrench: Usage ##

A query is JSON, checked against your fields. Create the model once, then render it: you own the recursion and every control.

```tsx
import {
  createQueryBuilderModel,
  type FieldConfig,
  QueryBuilder,
  type QueryBuilderChild,
  type QueryDocumentJson,
  useQueryBuilder,
  useRuleField,
  useRuleOperator,
  useRuleValue,
} from "@fragiola/query-builder-react";
import { useState } from "react";

// A field is a name the rules refer to and a datatype, which gives its operators and editor.
const FIELDS: readonly FieldConfig[] = [
  { name: "firstName", datatype: "text" },
  { name: "age", datatype: "number" },
];

// The query is a JSON document: what your server stores and sends back.
const QUERY: QueryDocumentJson = {
  version: 1,
  query: {
    type: "group",
    id: "root",
    combinator: "and",
    rules: [
      { type: "rule", field: "firstName", operator: "startsWith", value: "Ad" },
      { type: "rule", field: "age", operator: ">=", value: 18 },
    ],
  },
};

export function MembersFilter() {
  const [model] = useState(() => createQueryBuilderModel(QUERY, { fields: FIELDS }));

  return (
    <QueryBuilder.Root model={model} className="query">
      <QueryBuilder.Group aria-label="Members filter" className="group">
        <QueryBuilder.Combinator
          render={(props, state) => <button {...props}>{state.combinator.toUpperCase()}</button>}
        />
        <AddRule />
        <QueryBuilder.Rules className="rules">{renderChild}</QueryBuilder.Rules>
      </QueryBuilder.Group>
    </QueryBuilder.Root>
  );
}

// Declared outside the component: called again only for a new child.
function renderChild(child: QueryBuilderChild) {
  return <RuleRow nodeId={child.id} />;
}

// Every change is a command on the model.
function AddRule() {
  const { model } = useQueryBuilder();

  return (
    <button type="button" onClick={() => model.run("rule.add", { groupId: model.get("query").id })}>
      Add rule
    </button>
  );
}

// Your own controls, wired by part hooks that give `{ state, props, set }`.
function RuleRow({ nodeId }: { nodeId: string }) {
  const field = useRuleField(nodeId);
  const operator = useRuleOperator(nodeId);
  const value = useRuleValue(nodeId);

  return (
    <QueryBuilder.Rule nodeId={nodeId} className="rule">
      <select {...field.props} aria-label="Field" value={field.state.field} onChange={(event) => field.set(event.target.value)}>
        {field.state.fields.map((name) => <option key={name}>{name}</option>)}
      </select>
      <select {...operator.props} aria-label="Operator" value={operator.state.operator} onChange={(event) => operator.set(event.target.value)}>
        {operator.state.operators.map((name) => <option key={name}>{name}</option>)}
      </select>
      {value.state.editor === "none" ? null : (
        <input
          {...value.props}
          aria-label="Value"
          type={value.state.editor === "number" ? "number" : "text"}
          value={String(value.state.value ?? "")}
          onChange={({ target }) => value.set(value.state.editor === "number" ? Number(target.value) : target.value)}
        />
      )}
    </QueryBuilder.Rule>
  );
}
```

The query is data: write it for your database with a formatter.

```ts
import { formatSql } from "@fragiola/query-builder-react/format/sql";

// Parameterized by default: "firstName" LIKE $1 ESCAPE '!' AND "age" >= $2, with ["Ad%", 18].
const { sql, params } = formatSql(model.get("query-json"), { fields: FIELDS, dialect: "postgres" });
```

The full controls, the Vue and Angular versions, validation, drag and drop and the full API are in the [documentation](https://fragiola.com/query-builder/docs/getting-started/introduction). Every example runs live on [fragiola.com](https://fragiola.com/query-builder/examples).

## :hammer_and_wrench: Development ##

Requires [Node](https://nodejs.org) 24 or newer and [pnpm](https://pnpm.io) 12.

```bash
# Clone this project
$ git clone https://github.com/fragiola/query-builder

# Access
$ cd query-builder

# Install dependencies
$ pnpm install

# Playground on http://localhost:5173: every example live
$ pnpm dev

# Biome, the source layout and the generated command reference
$ pnpm check
$ pnpm typecheck

# Unit and component tests
$ pnpm test

# Build every package, with the .d.ts and bundle checks
$ pnpm build

# Pack and lint every package as it would be published
$ pnpm check:package

# End-to-end tests (Playwright)
$ pnpm e2e
```

Contributors and agents: read [AGENTS.md](AGENTS.md) first. Releases go to npm through Changesets and npm trusted publishing ([docs/releasing.md](docs/releasing.md)).

## :memo: License ##

This project is licensed under the MIT License. For more details, please refer to the [LICENSE](LICENSE) file.

Query Builder was studied from React Query Builder and written from scratch.


Made with :heart: by <a href="https://github.com/fragiola" target="_blank">Fragiola</a>

&#xa0;

<a href="#top">Back to top</a>
