# Fragiola Query Builder

A **headless**, accessible query builder: nested groups of rules (field, operator, value) joined by
combinators, edited with the pointer and the keyboard, validated as data, and exported to SQL,
MongoDB, JsonLogic or CEL (and parsed back from SQL, JsonLogic and MongoDB). It ships behaviour,
accessibility and the state every control needs. It ships **no CSS, no icons, no inputs, selects or
buttons, and no text**. Styling and controls belong 100% to the consuming developer; the package
never assumes Tailwind, shadcn or anything else.

Its architecture is Fragiola's (`../guidelines`), with **Dockable (`../dockable`) as the reference
implementation** (the command catalogue), Tree (`../tree`) as the closest domain (a nested
structure, paths, a feature registry, the keyboard and Pointer Events drag and drop), Grid Layout
(`../grid-layout`) for this file and the size and bench setup, and Calendar (`../calendar`) for the
toolchain, the scripts and the CI. A framework-free core holds everything that is not rendering;
each framework has a thin adapter.

| package | name | contains | depends on |
|---|---|---|---|
| `packages/core` | `@fragiola/query-builder` | the query document (v1) and its JSON Schema, the model and its command bus (commands with JSON Schemas, `get`/`is` keys, middleware, events), the fields and operators configuration with datatype inference, validation as data, the engine (structure keyboard, focus, announcements as data, part attributes), the feature registry and `dragAndDrop()` on `/drag-and-drop`, and the formatters and parsers on their own subpaths | DOM only, zero runtime deps |
| `packages/react`, `packages/vue`, `packages/angular` | `@fragiola/query-builder-react`, `-vue`, `-angular` | the primitives and part hooks over the core, the core re-exported (the React, Vue and Angular Epics) | the core (`workspace:*`, published as the exact version); the framework as a peer |
| `site` | `site`, private | the site export (fragiola.com/query-builder, contract v1.9), the dev proxy, the docs and the repository's script tests | |

Today `packages/core`, `packages/react`, `packages/vue`, `packages/angular`, `apps/playground`,
`examples/shared`, `examples/react`, `examples/vue`, `examples/angular` and `site` exist.

## Non-negotiable rules

1. **References are references only.** `../references/react-querybuilder` is studied to understand
   features, behaviour and edge cases. **Nothing is copied from it**: no code, files, types, tests,
   CSS, docs text, API taken as is, nor "adapted" or translated snippets
   ([Provenance](#provenance)). `packages/core/tests/guard.test.ts` fails on a header that claims a
   port.
2. **Light and fast, as a habit** (`../guidelines/architecture/size-and-performance.md`): no
   duplication, no heavy logic where simple logic works, zero runtime dependencies in the core;
   ESM only, `"sideEffects": false`, tree-shakeable, opt-in code on subpaths so an unused feature
   costs zero bytes ([Size](#size) and [Hot paths](#hot-paths)). There are **no numeric size or
   timing limits** and no size gate: work never stops, is refused or waits for a decision because
   of a package's size; the only question about added weight is whether it is the simplest way.
3. **Core + adapters.** All logic that is not rendering lives in `packages/core`, which never
   imports a framework and never touches global `document`, `window`, `requestAnimationFrame`,
   `ResizeObserver`, `crypto` or the timers: DOM access goes through the root element's
   `ownerDocument`/`defaultView`, ids come from an injectable `createId`. The model loads in plain
   Node (and formats on a server). `packages/core/tests/guard.test.ts` enforces it.
4. **One model API.** State is plain, frozen, JSON-shaped data; every change is a command
   (`<entity>.<verb>`) through the bus, which never throws on bad input and returns a typed
   `CommandResult`; every question is a key on `run`, `can`, `check`, `get`, `is`
   (`../guidelines/architecture/model-api.md`).
5. **Headless.** No CSS, class names, text or accessible names of the library's own; no element
   for state an app can show itself (inputs, selects, buttons): controls are part hooks on the
   app's elements (D10). State is `data-*` (present or absent) and ARIA only (D9).
6. **App policy stays in the app**: no undo/redo, persistence, translations, labels or
   announcement text in the packages; the examples show them as copyable code.
7. **Every rule a reviewer would otherwise remember is a test**: the guard test, schema/type
   equality, the layout check, the CI workflow guard, the bundle guard, the work-count
   tests.

## Decisions (D1–D12)

The decisions of Epic #5. A change that breaks one is a decision for the maintainer.

- **D1 Document.** `{ version: 1, query: Group }`. `Group = { type: "group", id, combinator, not?,
  disabled?, muted?, rules: (Rule | Group)[] }`; `Rule = { type: "rule", id, field, operator,
  value, valueSource?: "value" | "field", disabled?, muted? }`. `combinator` is one of the
  configured combinators (default `and`, `or`). Multi-value operators (`between`, `notBetween`,
  `in`, `notIn`) hold an **array** value; a joined string is read as its array (Epic #26, below).
  Ids are explicit, generated at load
  when missing (injectable `createId`). The JSON Schema, `validateQuery(json)` (the issues, each with
  its JSON path), `QueryBuilderValidationError` (thrown by the model on an invalid document) and
  `get("query-json")` (a stable round trip).
- **D2 Config is model options, not document.**
  `createQueryBuilderModel<Types>(json, { fields, operators?, combinators?, maxLevels?, validator?,
  createId? })`. A field: `name`, `datatype` (`text`, `number`, `boolean`, `date`, `select`),
  optional `operators`, `values` (options, option groups allowed), `valueSources`,
  `comparableFields`, `defaultValue`, `validator`. Operators and default values are **inferred
  from `datatype`** when omitted. Labels are data the app renders (no text in the package). Config
  functions never enter the document.
- **D3 Commands** (`<entity>.<verb>`, a `defineCommand` catalogue with JSON Schemas,
  `model.get("commands")`, the generated `site/docs/api/commands.mdx` checked by `pnpm check`):
  `rule.add`, `group.add`, `rule.set-field` (resets the operator and the value to the field's
  defaults), `rule.set-operator`, `rule.set-value`, `rule.set-value-source`, `group.set-combinator`,
  `group.set-not`, `node.remove`, `node.move { nodeId, to: { groupId, index } }`, `node.clone`,
  `node.group` (wraps a node in a new group), `group.ungroup`, `node.shift { nodeId, direction }`,
  `node.set-disabled` (cascades: a disabled group refuses edits under it), `node.set-muted`
  (excluded from the formatters), `batch`. Refusals (`refused`) for disabled nodes, `maxLevels` and
  the root group's removal; payload ids `nodeId`, `ruleId`, `groupId`.
- **D4 Validation is data, never a block.** `get("validation")` is a map by node id of
  `{ valid, reasons }` (the field validators and the query validator), memoised per node identity:
  an edit revalidates only the touched rule and its ancestors.
- **D5 Fine-grained reads (H1, H5).** Untouched nodes keep their identity; the node index by id is
  maintained incrementally (O(depth) per edit). Adapters subscribe **per node** to what the node
  shows: a group to its own fields and its **children id list** (an array whose identity changes
  only when the ids change), never to the group object, so editing a descendant re-renders no
  ancestor.
- **D6 Formatters and parsers are pure functions on subpath entries, not features.**
  `formatSql(query, options)` from `@fragiola/query-builder/format/sql` (likewise `/format/mongodb`,
  `/format/jsonlogic`, `/format/cel`, `/parse/sql`, `/parse/jsonlogic`, `/parse/mongodb`). They take
  the JSON document (and the fields config for type-aware output) and need no model, so they run on
  a server; muted nodes are skipped. Each adapter re-exports them on the same subpaths. Hand-written,
  zero dependencies, no grammar generators.
- **D7 SQL safety.** `formatSql` returns `{ sql, params }`, **parameterized by default** (a
  placeholder per dialect: `?`, `$1`, `@p1`, or named); the inline mode is an explicit opt-in that
  escapes values. Identifiers are quoted per dialect (`ansi`, `postgres`, `mysql`, `sqlite`,
  `mssql`) and **only configured fields are emitted** (an unknown field or operator is skipped and
  reported). `LIKE` patterns escape `%`, `_` and the escape character, with an `ESCAPE` clause.
  Round trips are tested with `parseSql`.
- **D8 Accessibility (no APG pattern for a query builder).** Each group is `role="group"` (named by
  the app), its rules a `role="list"` of `listitem`s. Native and app controls keep their own Tab
  order. **Structure navigation** is a roving focus over each node's handle (one tab stop for the
  structure): Up/Down the previous/next node in document order, Home/End the first/last, Left the
  parent group, Right a group's first child. Keyboard move: Space grabs, arrows move (Up/Down
  across siblings, into and out of groups), Enter drops, Escape cancels; the drop runs `node.move`
  through the bus. Focus after `node.remove` goes to the next sibling, else the previous, else the
  parent; after `rule.add`/`group.add` to the new node's handle. The engine emits announcements as
  data (`{ kind, nodeId, ... }`) for the app's live region; no text in the package.
- **D9 Part attributes.** `data-query-builder-part` on every element (`root`, `group`, `rule`,
  `rules`, `empty`, `handle`, `combinator`, `field`, `operator`, `value`, `drop-indicator`, ...) and
  `data-query-builder-path` (`/0/2`) on nodes; boolean state present or absent (`data-disabled`,
  `data-muted`, `data-invalid`, `data-dragging`, `data-not`). They come from core helpers
  (`get("…-attributes-by")`, a record from the model), so every adapter is identical.
- **D10 Controls are part hooks on the app's elements** (`../guidelines/decisions.md#no-element-for-state`).
  The core exposes, per rule, the state of its field, operator, value and value-source controls
  (`get("rule-controls-by", { ruleId })`: the current value, the options for the current field,
  the editor kind inferred from `datatype`, the arity — 1, 2 for `between`, n for `in` —, disabled,
  invalid) plus the commands; adapters wrap them as part hooks returning `{ state, props }`.
- **D11 Feature registry from the first feature** (`../guidelines/architecture/features.md`,
  following `../tree`'s `FEATURE_KEYS` table): `dragAndDrop()` from `/drag-and-drop` is the first
  feature. Pointer Events with pointer capture, rects measured once at drag start, pointer work on
  the root's `defaultView` animation frames, drop targets asked with `model.can("node.move", ...)`
  (a veto hides the indicator), a modifier for copy (`node.clone` + move) as an option.
- **D12 www before npm.** The library registers on fragiola.com before any npm release (the
  user's decision; precedent `@fragiola/calendar` Epic #22). Site contract: `../www/CONTRACT.md`
  **v1.9** (`CONTRACT_VERSION` `"1.9"` since Issue #28, Epic #29), dev port **5198**. The npm release followed, once the
  user validated the library on fragiola.com ([Releasing](#releasing)).

### Decisions taken during implementation

Recorded as the Epics land: what was decided, why, and what was left aside.

- **Utils follow the Fragiola core layout, not namespace objects** (Epic #5). A helper is one
  function in the domain folder that uses it (Calendar's rule), not a member of a `<domain>`
  object: an object's members are not tree-shaken and their names survive minification, which a
  light root avoids.
- **Benches are reports** (Epic #5; superseded on 2026-11-29 by Epic #21, which removed the timing
  targets the benches asserted). Each hot path's bench (`packages/core/tests/**/*.bench.ts`,
  Vitest's `bench` fixture) reports its median to the job summary and fails for no time; the
  deterministic guard stays the work-count tests in `pnpm test`.
- **Command descriptions are an opt-in subpath** (Epic #5, Issue #2; the Epic's Risk "core root at
  7 KB with a JSON Schema catalogue"). Measured: the payload and result schemas cost ~160 B in the
  root (the compact builders), the seventeen descriptions ~490 B. The root's `get("commands")`
  lists each command's name and JSON Schemas (what `dispatch` validates with);
  `describedCommands(model)` from `@fragiola/query-builder/command-descriptions` adds the
  descriptions an assistant reads, only when imported. Discarded: a lazily imported chunk
  (`get` is synchronous) and shorter descriptions (they would no longer tell an assistant enough).
- **Operator names** (Issue #2): `=`, `!=`, `<`, `<=`, `>`, `>=`, `contains`, `notContains`,
  `startsWith`, `notStartsWith`, `endsWith`, `notEndsWith`, `in`, `notIn`, `between`,
  `notBetween`, `null`, `notNull` (D1's camel case for the negations). Each datatype's list is a
  string in `src/config/operators.ts`; an operator's arity is inferred from its name (0 for the
  null checks, 2 for the betweens, n for the ins) unless the app's `operators` give it. Defaults:
  text `""`, number `0`, boolean `false`, date `""`, select its first option (empty option groups
  skipped); two bounds and an empty list for the multi-value operators; `null` for null checks.
- **Shapes are refused, contents are validated** (Issue #2): a value that does not fit its
  operator's arity (`"1 and 5"` for `between`, a number for `in`) is an `invalid_payload`; a joined
  string is normalized first (below), so `"1,5"` is no longer refused; whether it is a good
  value is validation (D4): the core's reasons are the codes `unknown-field`, `unknown-operator`,
  `invalid-value`, `unknown-combinator`, then the app's reasons. A group's validation is its own
  (combinator, the app's `validator`), never its children's, so an edit revalidates the path only.
- **Placements and shifts** (Issue #2): `to.index` is the node's index once placed (at most the
  end); `node.shift` moves a node one place among its siblings and, past the first or last, out of
  its group (before or after it); the root's ends refuse. `maxLevels` counts the root as level 1.
- **Ids** (Issue #2): the default `createId` is a counter (`n1`, `n2`, …) that skips the query's
  ids; ids missing at load come from it, a taken id is refused (`/id`).
- **The engine** (Issue #3): `createQueryBuilderEngine(model, { features })` exposes `run`, `can`,
  `check`, `get`, `is`, `subscribe` (the announcements) and `adapter` (`attach(root)` returns the
  detach, `flush()` after a render focuses a node waiting for its handle, `subscribe` for view
  changes). Its keys: `run("focus", { nodeId })`, `get("active-node-id")` (the structure's tab
  stop), `get("part-attributes-by", { part, nodeId })` (the model's record plus `tabindex` on the
  handles and the features' state). It reaches the DOM through the attached root only (handles are
  found by `data-node-id`, timers and frames through its `defaultView`).
- **Parts and roles** (Issue #3, D8, D9): `root`, `group` (`role="group"`), `rules` (`role="list"`),
  `item` (`role="listitem"`, wrapping each child, rule or group), `rule`, `handle`, the controls
  `combinator`, `not`, `field`, `operator`, `value-source`, `value`, `drop-indicator`, and `empty`
  (Epic #26: a group's empty state, no role, beside `rules`). Every part of a node carries
  `data-node-id`; `group`, `rule` and `empty` carry `data-query-builder-path` (`/` for the root,
  `/0/2`; `empty` its group's), `group` and `rule` `data-muted`, `data-invalid`, `data-not`; every
  part but `rules` and `item` carries `data-disabled`. With `dragAndDrop()`: `data-dragging` on the dragged node's parts and
  `data-drop-target` on the `rules` of the group a drop would land in.
- **Keyboard move is drag and drop's** (Issue #3; Tree's `keyboard-drag` precedent): Space, the
  arrows, Enter and Escape on a handle move a node only with `dragAndDrop()` installed, so the root
  pays nothing for it. Without the feature, apps move nodes with `node.shift` or
  `node.move` from their own buttons. Up/Down go through every place the node may take (each
  group's gaps in document order, places `model.can` refuses skipped).
- **Drop targets** (Issue #3): under the pointer, the innermost node: a rule's upper half is before
  it, its lower half after; a group's head (above its first child) is inside it but for its top
  quarter (before it), and below its children is after it; the root is always inside. A target is
  shown only when `model.can` accepts its command (`node.move`, or `node.clone` with the
  `copyKey` modifier). The hover changes nothing in the model: no transient commits, one command at
  the drop (the Issue's "transient steps" are not needed, since no preview lives in the model).
- **Dry runs never ask the app for an id** (Issue #3): during `can`/`check` (and so a drag's hover)
  `createId` gives a placeholder, so an app's id source is never consumed by a question.
- **A feature entry shares no chunk with the root** (Issue #3): a runtime import of a root module
  from a subpath makes tsdown split a shared chunk, measured at ~150 B more for the root (chunk
  imports and exports). `dragAndDrop()` builds its own results and imports only types.
- **The formats** (Issue #4, D6, D7): every formatter returns its output and `skipped`
  (`{ nodeId, reason }`: `unknown-field`, `unknown-operator`, `invalid-value`,
  `unknown-combinator`); every parser returns `{ query, issues }` (`query` a document without ids,
  the model makes them; `null` with the issue that stopped it, `at` an offset or a JSON path). A
  number field's numeric strings are written as numbers; a `between`'s numeric bounds are sorted
  unless `preserveOrder`. SQL and CEL parenthesize a group only among siblings, so a round trip keeps the text. MongoDB: comparisons
  `$eq`/`$ne`/…, text operators as escaped regexes (`^…` and `…$` anchored), `between` as
  `$gte`+`$lte`, `notBetween` as `$or` of `$lt`/`$gt`, a negated group as `$nor` (never `$not`,
  which takes one field's operators), a field value source as `$expr`. JsonLogic: standard
  operations only (`in` for substrings and lists, `substr` compared for starts and ends, the
  three-argument `<=` for between, `!` for negation), so any engine runs it. CEL: `&&`/`||`,
  method calls for text, `in` lists, double-quoted strings with CEL's escapes; a field that is not a
  CEL identifier (dotted selections allowed) is skipped. Parsers read a negation of a single rule as
  its opposite operator (`NOT a = 1` is `a != 1`), and `NOT ( … )` as a negated group.
- **An empty group is no condition** (Epic #26, Issue #23; it replaces Epic #12's rule that an empty
  group was its combinator's identity, an empty `or` false). A group with nothing to write (no
  children, or every child muted or skipped) is left out of its parent in every format, negated or
  not, whatever its combinator (`src/format/shared/walk.ts` drops it, so no formatter special-cases
  it); when nothing is left at the root, the output is the format's match-all (SQL `1 = 1`, MongoDB
  `{}`, JsonLogic and CEL `true`). An `in`/`notIn` rule with an empty list is the same case, an
  unfinished rule: left out and reported `invalid-value`. No formatter writes a constant false. Why:
  an empty builder is "no filter yet", and an unfinished `or` group inside an `and`, or a builder
  switched to `or` before its first rule, matched nothing under the identity rule, emptying the
  result. The parsers read each match-all back (`1 = 1`, `{}`, `true`: the empty query at the root,
  left out inside a group, `src/parse/shared/nodes.ts`' `groupOf`); a constant false (`1 = 0`, a
  `$nor` of `{}`, `false`, a negated match-all) has no document form and is an issue
  (`a constant false has no query form`). Discarded: keeping the identity rule for `and` only (an
  empty `or` would still be the odd case), and writing a negated empty group as false.
- **Formats and parsers carry no model code** (Issue #4; Epic #26 reworded it from "share code
  only among themselves"): `src/format/shared/walk.ts` and `src/parse/shared/nodes.ts` are chunks of
  their entries; of the root's modules they import at run time only the pure
  `src/document/split-values.ts` (a shared chunk with the root, no model code), which
  `scripts/check-bundle.ts` enforces (`PURE`).
- **A joined multi-value string is read as its list** (Epic #26, Issue #24; it answers the v1
  report's open point "a document with a joined `between` string still loads; the rule is only
  marked invalid"). A string value of an arity-2 or arity-`n` operator (`between` `"1,5"`, `in`
  `"a, b ,c"`, as older documents and other tools store it) is split on commas, each part trimmed;
  for `between` only when it gives exactly two non-empty bounds, for `in` non-empty items; else it
  stays as given (invalid, `invalid-value`; refused by `rule.set-value`). The model types the parts
  by the field's datatype (numeric strings on a `number` field become numbers; a `field` value
  source keeps its names), at load (`loadQuery`'s `ruleValue`), in `rule.add`, `rule.set-value`
  (so `dispatch`) and `rule.set-operator` (a value the new operator reads is kept). One pure module,
  `src/document/split-values.ts` (`splitValues`, `typedValue`, and `builtInArity`, moved there from
  `src/config/operators.ts` so the formatters share it), is imported by the model and by the
  formatters' walk, which read raw documents the same way: a joined `between` formats like its
  array. The order is kept (`"5,1"` is `[5, 1]`; sorting stays the formatters' `preserveOrder`
  concern). `get("query-json")` of such a document is the normalized document, so its round trip
  is the normalized form. The separator is a comma only: a text bound with a comma is stored as an
  array. Discarded: refusing joined strings at load (it would break stored documents and tools that
  write that form) and other separators.
- **Focus and the tab stop** (the Epic's final review): the engine hears the model only while
  attached (`attach` subscribes and adds a middleware that notes where the focus is when a command
  starts, since an adapter may render before the commit is heard). After a commit it moves the focus
  only when the focus was in the builder: to a new node after an add, a clone or a wrap; after a
  removal, to the next sibling, else the previous, else the parent, when the focus was in what went
  away (a handle or a control of the removed node). The tab stop is the node last focused while it
  exists, else the root. `run("focus", { nodeId })` on a missing node does nothing.
- **Ungrouping a negated or muted group is refused** (the Epic's final review): its children in its
  place would change what the query means (a `not`) or start appearing in the formats (a `muted`).
- **Inline SQL and backslashes** (Issue #4): inline mode doubles backslashes in MySQL only; for
  PostgreSQL it assumes `standard_conforming_strings = on` (the default since 9.1), where a
  backslash is an ordinary character. Parameterized mode, the default, is safe whatever the server
  settings.
- **Lookup tables of the formats and parsers are null-prototype** (the Epic's final review): an
  operator named `toString` or `__proto__` is no operator, skipped or refused like any unknown one.
  Parsers answer nesting deeper than the stack with an issue (`nested too deeply`).
- **The root's size budget** (Epic #5): superseded on 2026-11-29 by Epic #21. The budgets are gone
  (no numeric size limits, `../guidelines/decisions.md#size-and-performance`); a change to the
  root is kept light as any other.
- **Site export waits for the embed app** (Epic #5). The CI job existed from the first commit, its
  step running once `site/export.ts` exists (`hashFiles`): the React Epic (#9) brought it.

## The React adapter

`@fragiola/query-builder-react` (Epic #9, Issue #6): the `QueryBuilder` namespace and the part hooks
over the core, which it re-exports whole (`export *`; `tests/index.test.ts` fails on a local name
that shadows a core one), with the core's subpaths mirrored (`/drag-and-drop` adds
`DropIndicator`; `/format/*`, `/parse/*`, `/command-descriptions` re-export).

- **Primitives** (`src/components/`): `Root` (owns the engine of its `model`, attaches it to its
  element, `features`, `onAnnounce`), `Group` (`role="group"`, default the root group), `Rules`
  (`role="list"`, a children function per child, each child in an item element, `role="listitem"`),
  `Empty` (Epic #26: its children only while its group has no children, beside `Rules`), `Rule`,
  `Handle` (a `button`: the roving focus and the drag handle), `Combinator` (a `button` that
  switches to the next combinator), `Not` (a toggle `button`, `aria-pressed`) and, on
  `/drag-and-drop`, `DropIndicator` (rendered only while a drag targets its node, `data-position`).
  Every primitive keeps the contract: `render` (element or function), forwarded props, handlers
  composed internal first, `className`/`style` functions of the state, `ref` as a prop, boolean
  `data-*` present or absent, no text, no `aria-label` (`tests/contract.test.tsx`).
- **Part hooks** (`src/hooks/`, D10): `useRuleField`, `useRuleOperator`, `useRuleValue`,
  `useRuleValueSource`, `useGroupCombinator` give `{ state, props, set }`: the control's state, the
  attributes and `disabled` (`aria-invalid` on the value) for the app's own element, and `set(value)`
  running the control's command. `useGroup`, `useRule` give `{ state, props }`; `useQueryBuilder` the
  model and the engine. A hook's id defaults to the enclosing node, else the root group.
- **Per-node subscriptions** (D5, `src/utils/node-store.ts`): a commit is walked from the root only
  where nodes changed (identity, place, an inherited lock or mute), and only those nodes' parts
  (and the nodes taken out) are told; a view change of the engine tells the nodes it concerns (the
  tab stop left and taken, a drag's node and targets) and the root's element. Each part reads its
  attributes and its slice of the model again only then, and keeps its snapshot object when nothing
  in it differs, so React skips the render. Gates: `tests/render-counts.test.tsx` (H1, H5) and
  `tests/view-reads.test.tsx`.

### Decisions taken in Epic #9

- **The children function gets a child reference, not the node** (Issue #6). `Rules` calls
  `children({ id, type })`, the same object while the child is, memoized on the function and that
  object (Calendar's `MemoCall` contract). Giving the node itself would call the function again on
  every edit of the child (the node is a new object), re-rendering the app's whole rule for a
  keystroke (H1). The app's components read what they show through the part hooks.
- **Controls are `{ state, props, set }`** (Issue #6, D10). `props` carries no `value` or
  `onChange`: how an element holds a value (a number input, two inputs for a between, a multiselect)
  is the app's; `set` is the command, stable per node.
- **`Combinator` and `Not` are buttons** (Issue #6): a press cycles the combinators, or toggles the
  negation, with the label yours. A select of combinators is `useGroupCombinator` on the app's own
  element.
- **The model is the app's** (Issue #6). `Root` takes a `model` (created once, `useState`): there is no
  controlled `query` prop, since the core has no command that replaces the whole query and a new model
  per change would remount every part. Persistence subscribes to the model (`get("query-json")`), a
  restore creates a new model (`examples/react`'s `_kit/`).
- **A removal re-renders the rule elements whose place changed** (Issue #6, H5). Taking out a node
  changes the `data-query-builder-path` of the siblings after it: their `Rule` (or `Group`) element
  renders once for the new path; their controls and the app's components do not. Adding at the end,
  and removing the last, render no sibling at all.
- **A handle that unmounts with the focus takes it back when it mounts again in the same commit**
  (Issue #6): a drop moves a node to another group, which remounts its parts; the engine focused the
  old handle. Later mounts take nothing back.
- **The engine's `tabindex` is React's `tabIndex`** on `Handle` (the engine's record uses the DOM
  attribute's spelling).
- **A press inside a handle starts a drag** (Issue #6): `dragAndDrop()` finds the handle with
  `closest`, so an icon inside it works (a fix in the core's `/drag-and-drop`, not the root).

## The Vue adapter

`@fragiola/query-builder-vue` (Epic #12, Issue #10): the React adapter's public shape in Vue 3.5
idioms (`../guidelines/components/primitives.md#in-vue-and-angular`), the core re-exported whole
(`tests/index.test.ts`) and its subpaths mirrored (`/drag-and-drop` adds `DropIndicator`).

- **Primitives** (`src/components/`, `.ts` render functions, `definePrimitive` from Calendar):
  `Root` (`model`, `features`, `@announce`), `Group`, `Rules`, `Empty`, `Rule`, `Handle`,
  `Combinator`, `Not` and, on `/drag-and-drop`, `DropIndicator`, the same parts, roles and
  attributes as React's.
  The contract in Vue's terms (`tests/contract.test.ts`): `as` (a tag or a component) and the
  `#render="{ props, state, children }"` scoped slot replace `render`; plain `class`/`style` merged
  as Vue merges them (no function form: state looks go through `data-*` or the slot's `state`);
  listeners composed internal first; a template ref is the part's component (`$el` its element).
  `Rules`' default scoped slot is React's children function (`v-slot="{ child }"`, the same
  `{ id, type }` object while the child is); `item` is an attributes object for every item element.
  `Combinator`, `Not`, `Handle`, `Group` and `Rule` give their state to their default slot
  (`v-slot="{ combinator }"`). `Rule`'s `nodeId` defaults to the enclosing item's.
- **Composables** (`src/composables/`, D10): `useRuleField`, `useRuleOperator`, `useRuleValue`,
  `useRuleValueSource`, `useGroupCombinator` give `{ state, props, set }` (`state` and `props`
  computed refs, `v-bind="props"`), `useGroup`, `useRule` `{ state, props }`, `useQueryBuilder`
  `{ model, engine }`. A node id is a value, a ref or a getter; it defaults to the enclosing node,
  else the root group.
- **Per-node subscriptions on shallow refs** (D5, `src/utils/node-store.ts`): React's commit walk,
  each node's version a `shallowRef` that only its parts' computeds read; the query, the model and
  the engine never enter Vue's reactivity. Each part's snapshot is a computed that keeps its
  previous object while nothing in it differs (Vue 3.4's computed `oldValue`), so a render that
  reads it re-runs only when what it shows changed. Gates: `tests/render-counts.test.ts` (H1, H5,
  React's results: the same components render, named `QueryBuilder<Part>`) and
  `tests/view-reads.test.ts`, on templates compiled at runtime (stable slots, as an SFC's).

### Decisions taken in Epic #12

- **No `v-model:query`** (Issue #10; the Epic's scope named it): the React adapter's decision holds
  (the model is the app's, the core has no command that replaces the whole query). A new model is a
  new query builder: `Root` remounts what is inside it on a new model or another list of features
  (by names), so an app keeps a restored model in a `shallowRef`. The app's own content inside
  `Root` mounts again too (a component's `setup` keeps the model it ran with, so a remount is the
  only safe swap): the examples give the focus back to the button that loaded the model
  (undo-redo, controlled-and-persistence, import-sql) and set a live region's text after the new one
  mounted; the docs say so (`api/root`, `concepts/performance`).
- **A slot as React's children function** (Issue #10): `Rules` hands each item one function for its
  life when its slots are a template's stable ones (Vue's `SlotFlags.STABLE`, or `$stable` on a
  render function's), else the slot itself, so a dynamic slot renders every child again
  (Calendar's `memoSlot`, the identity contract of `../guidelines/components/primitives.md#composition`).
  No `MemoCall` component: Vue skips a child component whose props did not change, so an item calls
  its slot in its own render and tracks the app state the slot reads there.
- **One flush of the engine per tick of mounts** (Issue #10): `engine.adapter.flush()` looks the
  handles up in the document, so a flush per mounted handle cost a 1,000-rule mount O(n²) in Vue,
  whose root attaches before its children mount (React attaches after). The store batches the
  mounts' flushes into one microtask; a handle that unmounts with the focus still takes it back
  when its node mounts again in the same flush (`store.lost`).
- **A part's attributes hold no absent key** (Issue #11): `v-bind` of an `undefined` overrides
  what the app's component sets (a `role="switch"` came out `undefined` on Reka UI's switch), so
  the snapshot drops the core record's `undefined` entries. React's spread is unaffected.
- **No `typedQueryBuilder<Types>()`**: the composables take the registry as a type argument
  (`useRuleField<Types>()`), as React's hooks; the primitives are not generic (a render-function
  component cannot infer them from a template) and nothing they take needs the registry.
- **The Vue examples' kit is Calendar's Vue kit** (Issue #11): Fragiola UI is React-only, so
  `examples/vue/src/components` holds the pieces the examples use over Reka UI 2.11.0 with the
  React kit's classes (Calendar's ports of `Clickable`, `Input`, `Field`, `Select`, `Checkbox`,
  `SegmentedControl`, plus `Switch`, `Badge` and `Textarea` written here); the families, `cn` and
  the palettes are copies of examples/react's vendored files (`tests/vendored.test.ts`). The select
  wears the newer registry's positioner classes (`isolate z-50 outline-none`) on Reka's content.

## The Angular adapter

`@fragiola/query-builder-angular` (Epic #15, Issue #13): the React and Vue adapters' public shape in
Angular 22 idioms, zoneless (`../guidelines/components/primitives.md#in-vue-and-angular`), the core
re-exported whole (`tests/index.test.ts`) and its subpaths mirrored as ng-packagr secondary entries
(`/drag-and-drop` adds `*queryBuilderDropIndicator`). Built by ng-packagr on TypeScript 6.0.3
(pinned in this package only: the Angular compiler supports `>=6.0 <6.1`), packed from its folder
(`scripts/check-dist.ts` removes ng-packagr's manifests and checks the bundles' imports, as Calendar's).

- **Directives** (`src/lib/directives/`, `QUERY_BUILDER` lists them): standalone attribute
  directives on the app's own elements, the part's node id the selector's input (a bare attribute
  is the default): `[queryBuilderRoot]="model"` (`features`, `(announce)`), `[queryBuilderGroup]`,
  `[queryBuilderRules]` with its children template `*queryBuilderChild="let child"` (React's
  children function: one view per child, keyed by id, its context the same `{ id, type }` for the
  child's life) whose element is the item (`[queryBuilderItem]="child"`, `role="listitem"`),
  `[queryBuilderRule]`, `[queryBuilderHandle]`, `[queryBuilderCombinator]` (a press cycles),
  `[queryBuilderNot]` (`aria-pressed`), and the controls `[queryBuilderField]`,
  `[queryBuilderOperator]`, `[queryBuilderValue]`, `[queryBuilderValueSource]` (D10: the part's
  attributes and `disabled` on the app's element, `state()` and `set(value)` through `exportAs`).
  `*queryBuilderDropIndicator="let drop"` on `/drag-and-drop` is structural (its element exists only
  while a drag targets its node), and so is the empty state `*queryBuilderEmpty="let empty"` (Epic
  #26: its element exists only while its group has no children, beside `[queryBuilderRules]`). The contract in Angular's terms (`tests/contract.test.ts`): the
  directive sits on the consumer's element (Angular's `render`), its classes and attributes kept,
  state through `exportAs` signals and `data-*`, a template reference the host element.
- **Injection functions** (`src/lib/inject/`): `injectRuleField`, `injectRuleOperator`,
  `injectRuleValue`, `injectRuleValueSource`, `injectGroupCombinator` give `{ state, props, set }`
  (signals), `injectGroup`, `injectRule` `{ state, props }`, `injectQueryBuilder` `{ model, engine }`
  (signals: another model on the root is another value). A node id is a value or a getter; it
  defaults to the enclosing node (the element injector's), else the root group.
- **Per-node signals** (D5, `internal/utils/node-store.ts`, Vue's store with signals): each node's
  version a signal only its parts' computeds read; the query, the model and the engine never enter
  Angular's reactivity. A part's snapshot keeps its previous halves while nothing in them differs.
  Attributes are written by effects (`bindAttributes`), never host bindings: a host binding belongs
  to the app's view, which a change would render again whole. Gates: `tests/render-counts.test.ts`
  (H1, H5: OnPush app components counted by their template runs, the engine's part reads by node,
  the attribute writes by a MutationObserver) and `tests/view-reads.test.ts`.
- **The `internal` entry** (`internal/`, Calendar's): the tokens, the store and a part's wiring,
  shared by the root entry and `/drag-and-drop` (ng-packagr entries share code only through their
  public APIs). Not an app's API. `scripts/size-report.ts` counts the sibling entries an ng-packagr
  bundle imports by the package's name, so the root's reported size includes it.

### Decisions taken in Epic #15

- **No `[(query)]`** (Issue #13; the Epic's scope named it): the React adapter's decision holds (the
  model is the app's, the core has no command that replaces the whole query). Unlike Vue, nothing
  remounts on a new model: every part reads the root's instance through a signal, so another model
  reads every part again in place (a child whose id and type stay keeps its view, and so its focus).
- **One render per root and task** (`renderSoon`, Flow's; `../guidelines/architecture/core-and-adapters.md#an-angular-adapter-without-zonejs`):
  after a model commit or an engine view change, the root calls `ApplicationRef.tick()` in a
  microtask, its error to the app's `ErrorHandler`. `tests/keyboard.test.ts` reads a key press's
  result after microtasks only.
- **A template listener marks its component and its ancestors for check** (Angular's own rule):
  typing in a value input renders `ValueInput` and runs its ancestors' templates once, unchanged
  (`AppRule`, `AppGroup`); no sibling renders, and only the edited rule's and its ancestors' parts
  are read again. The same edit as a command renders `ValueInput` only. Both are gated.
- **One flush of the engine per tick of mounts** (Vue's decision): each handle asks the store for a
  flush after its render (`afterRenderEffect`), batched in a microtask. A view of a child that goes
  away with the focus on its handle hands its node to the store (`store.lost`), so the node's
  handle takes the focus back where it lands in the same render (a keyboard drop); a child moved
  within its group keeps its view, and what had the focus in it takes it back (Angular's move
  blurs it). Another model's engine takes the focused handle as its tab stop.
- **A node part reads an item on its own element** (`QUERY_BUILDER_ITEM`): a
  `[queryBuilderRule]` on the `[queryBuilderItem]` element is for its child; the other parts and
  the injection functions read the nearest node, their own element's included (a component that
  hosts `[queryBuilderRule]` and calls `injectRuleValue()`).
- **`injectQueryBuilder().model()` is not read during construction**: the root's required input is
  not set yet while its content is created (NG0950); computeds, effects and handlers read it.
- **No absent attribute** (Vue's decision): the control `props` drop `undefined` entries; `disabled`
  is present or absent, `aria-invalid` `"true"`/`"false"`.

### Decisions taken in Epic #26

- **The empty state is a primitive with no text** (Issue #25; data-grid's `Empty` precedent,
  `../guidelines/components/primitives.md#empty-states`): `QueryBuilder.Empty` (React, Vue),
  `*queryBuilderEmpty` (Angular) render the app's content only while their group has no children.
  Its node is the enclosing group, else the root, or `nodeId`; a rule's id shows nothing. It sits
  beside `Rules`, never in its `role="list"`.
- **Its attributes are a part of `part-attributes-by`**, `get("part-attributes-by", { part:
  "empty", nodeId })`, not a new `empty-attributes-by` key: every other part reads its record the
  same way, and the engine adds the features' state there. No `is("group-empty")` key: the part
  reads `group-children-ids-by` (one subscription per group, the same as `Rules`), and keeps its
  snapshot while the emptiness is the same, so a second child, a removal of one of two or an edit
  renders it 0 times (`tests/empty.test.*` in each adapter).
- **Angular's `*queryBuilderEmpty` is structural**, as `*queryBuilderDropIndicator`: the view
  lives while the group stays empty (an attribute change, a lock, updates its element in place).
- **The examples' empty state** (every example, the playground, and the sixteenth example
  `empty-query`, which starts empty and shows each format's match-all): a message and "Add rule",
  plus "Add group" at the root of the examples that render groups (the five root-only examples
  offer what their header offers: a group they cannot render would be a broken row); a nested group
  shows a compact line. Its buttons go away with it, so `_kit/focus.ts`'s `focusAdded` moves the
  focus into the new node once it rendered: its handle (the engine already focused it, D8), else
  its first control (most examples render no handles).

### Decisions taken in Epic #35

A review of 0.1.0 (five bugs in the formatters and parsers, one in the engine's work).

- **A null check reads no value, so its `field` value source names no field** (Issue #33): the
  shared walk treats a rule as compared with a field only when its operator takes a value.
  `rule.set-operator` keeps `valueSource` on the rule: the document does not change, and the
  source is there again when the operator goes back to one that takes a value.
- **`parseSql` reads what `formatSql` writes for a list of fields**: an `IN` list is all values or
  all fields (an `in` rule with a `field` source), as `BETWEEN`; a mix is an issue. The parser
  checks no field list; the formatter still writes only configured fields, each name of the list
  checked (`tests/format/field-sources.test.ts`).
- **JsonLogic writes `endsWith ""` as the empty start** (`substr [field, 0, 0] == ""`), true for
  every text; it reads back as `startsWith ""`, an equivalent rule. From `-0`, `substr` takes the
  whole text.
- **`parseMongoDb` refuses a field compared with an empty document** (`{ a: {} }`): an issue at
  the field's path; only the empty query is the match-all.
- **The engine's `flush` does nothing while no node waits for the focus** (Issue #34): every
  mounted handle calls it, and each call looked every handle up. A work-count test guards it
  (`tests/engine/query-builder-engine.test.ts`).

## Examples and the playground

Epic #9, Issue #7 (from Calendar's and Dockable's, `../guidelines/docs/site.md#examples`):

- `examples/shared` (`examples-shared`, private, no framework): each example's metadata
  (`src/meta/<slug>.ts`), the five themes (`light`, `dark`, `ide`, `paper`, `terminal`: values only,
  the query builder's shape tokens `--qb-*`: gap, indent, group padding, branch lines' width, style
  and elbow radius, handle size, drop indicator, combinator case), the embed protocol, the manifest
  and loader generator, and every Playwright spec (smoke in every theme with axe, themes on computed
  styles, iframe and messages, the empty state of every example, `examples/<slug>.spec.ts`), run
  against each framework's embed.
  `COMPLETE_FRAMEWORKS` is React, Vue and Angular.
- `examples/react` (`examples-react`): the embed app (`?id=&theme=`), the sixteen examples
  (`src/examples/<slug>/`, README), `_kit/` (the demo's fields and labels, its queries, the
  announcements in words, the undo history, persistence, the focus after an add from an empty
  state: app policy as copyable code), Fragiola UI
  vendored from the registry's default base (`scripts/vendor-fragiola.ts`, committed copies), and
  the contract tests (`tests/examples.test.ts`: copyable imports, the code panel's files, the kit;
  `tests/themes.test.ts`: tokens and no fixed colour). Dev port 5198.
- `examples/vue` (`examples-vue`, Epic #12, Issue #11; Calendar's Vue app): every example id of
  examples/react as `src/examples/<slug>/index.vue` with sibling SFCs (one per React component,
  kebab-case), React's `styles.ts` and framework-free modules copied (the tests compare them),
  `_kit/` React's with the package's name changed, the kit pieces over Reka UI. Every shared spec
  runs unchanged against it, none skipped. TypeScript 6.0.3 and `vue-tsc` 3.3.14 in this app only
  (vue-tsc does not run on TypeScript 7); `packages/vue` is plain `.ts` and typechecks with
  TypeScript 7's `tsc`.
- `examples/angular` (`examples-angular`, Epic #15, Issue #14; Calendar's Angular app): every
  example id of examples/react as `src/examples/<slug>/index.ts` (the default-exported, OnPush
  standalone component) with one sibling component file per React component, React's `styles.ts`
  and framework-free modules copied (`tests/examples.test.ts` compares them), `_kit/` React's with
  the package's name changed. The kit (`src/components`) is Calendar's Angular kit (directives and
  components on native elements: `Button`, `Input`, `Field`, `Select`, `Checkbox`,
  `SegmentedControl`, plus `Switch`, `Badge` and `Textarea` written here) wearing the React kit's
  classes (`tests/vendored.test.ts`); the families, `cn` and the palettes are copies of
  examples/react's vendored files. A component host that takes no box in its parent's layout (a
  React fragment's place) is `host: { class: "contents" }`, Calendar's. A new model goes through a
  signal on `[queryBuilderRoot]`: nothing remounts, so the React and Vue examples' focus restoring
  is not needed. Angular drops whitespace-only text between elements: a space between inline
  elements is `&ngsp;`. Every shared spec runs unchanged against it, none skipped. TypeScript 6.0.3
  and `ngc` in this app (the Analog Vite plugin compiles it zoneless).
- `apps/playground` (`pnpm dev`, port 5173): every example rendered in place with the themes, the
  dev-only scenarios (`src/scenarios/`: a 1,000-rule query) and the unstyled fixture
  (`fixtures/bare/`) its suite drives: the structure's keyboard (D8), drag and drop, focus kept
  while typing, axe, and H1 in a real browser.

### Decisions taken in Issue #7

- **No overlay promotion** (contract §5.4): no example opens a modal overlay (Fragiola UI's selects
  are non-modal popups), so the embed never sends `overlay` and a frame is never promoted. An example
  that adds a dialog ports `overlay-promotion.ts` from Calendar.
- **A rule's element carries `palette-raised`**: Fragiola UI paints any `[data-invalid]` subtree in
  its danger palette, and the core marks an invalid rule `data-invalid` (D9): the class keeps the
  controls readable (axe), and the validation example shows the invalid state its own way.
- **`layout: "flow"` is the default**: a query grows with its rules, so the frame takes its height.
- **Each example carries its own controls** (a `controls.tsx` beside its `index.tsx`, or in it): an
  example is copied as one folder, and `_kit/` holds no assembly (`tests/examples.test.ts`).
- **The examples pin `@fragiola/primitives-react` 0.3.0**, the version the registry's default base
  requires today, though younger than the 7-day rule: it is a first-party package of the ecosystem.

## The site export

Epic #9, Issue #8 (from Calendar's `site/`, contract v1.8 per `../www/CONTRACT.md`):
`pnpm site:export --base /query-builder --out <dir>` builds the packages and each framework's embed (under
`/query-builder/embed/<framework>/`, with its `manifest.json`), copies `site/docs`, writes `project.json`
(`frameworks: ["react", "vue", "angular"]`) and `examples.json` (the three
levels, the five themes with their CSS), then validates the output against the contract
(`site/contract.ts`, the version read from `../www/CONTRACT.md` when checked out, pinned `1.9` in
CI) and exits non-zero on any problem. Since Issue #28 (Epic #29) it targets v1.9, www's current
revision: v1.9 adds the optional `project.json` `blocks` (a Blocks page) and a manifest example's
`block`, which the query builder does not use, so a `/blocks` link is refused like `/create`
("no page", tested). `pnpm site:dev` serves the embed with hot reload on port 5198
behind a small Node proxy (`site/dev-proxy.ts`) under `/query-builder/embed/<framework>/`.

The docs (`site/docs`): getting started, concepts (the document, the commands, fields and
datatypes, validation, controls, composition, the primitive contract, keyboard and accessibility,
performance), guides (formatting and parsing, SQL safety, drag and drop, persistence and undo, the
empty state), the
React primitives and hooks, the Vue primitives and composables (`api/vue.mdx`), the Angular
directives and injection functions (`api/angular.mdx`; every page with framework code has a
`<Framework name="react">`, a `<Framework name="vue">` and a `<Framework name="angular">` variant),
and the core (model, commands — generated —, engine, JSON document, formats). `site/tests/contract.test.ts` validates the export in memory and the Epic's pages;
`site/tests/docs-reference.test.ts` fails when an export, a prop, a state field, a model or engine
key, a format function or an example is missing from its page (its "the Vue reference" and "the Angular
reference" blocks: every export and part of each package on `api/vue.mdx` and `api/angular.mdx`). The library is registered in
`../www/projects.json` (fragiola/www#98).

## Size

`pnpm size` (`scripts/size-report.ts`) is a **report**, never a gate: after `pnpm build` it prints
(and, in CI, writes to the job summary) the min + gzip size of every public entry, with every chunk
it imports (a feature counts what the root does not already bring; an ng-packagr bundle counts the
sibling entries it imports), and of every built file. An entry not built yet is reported as such.
No size fails it, and no entry has a numeric limit (Epic #21, which removed `size-budgets.json`).

The reference (react-querybuilder v8.29.0) ships immer and Redux and every formatter in its root
entry; here each format, parser and feature costs an app nothing until it is imported.

## Hot paths

Each has a bench (`pnpm bench`, a report of its median that fails for no time) and a deterministic
work-count test (`pnpm test`, which guards the behaviour).

| hot path | work-count test |
| --- | --- |
| H1 update one rule's value in a 1,000-rule query | visits O(depth) nodes; re-renders only that rule's parts (0 renders of ancestors and siblings) |
| H2 model load (1,000 and 10,000 rules) | linear: nodes visited = nodes in the document |
| H3 format 1,000 rules to SQL | one visit per node |
| H4 parse a 1,000-rule SQL string | linear in tokens |
| H5 add / remove a rule | 0 renders of sibling rules |
| H6 drag frame on a 500-rule query, per pointermove | 0 layout reads per frame after drag start (rects measured once at start), rAF-batched |

## Commands

| command | does |
|---|---|
| `pnpm install` | install dependencies (pnpm 12.22.0, `packageManager`) |
| `pnpm dev` | the playground (`apps/playground`, port 5173): every example in place, the scenarios and the fixtures |
| `pnpm check` | Biome lint + format + assist (non-mutating), then `check:layout` and `check:commands` |
| `pnpm check:commands` | builds the core, then `packages/core/scripts/generate-command-docs.ts --check`: fails when `site/docs/api/commands.mdx` drifts from the catalogue (`pnpm --filter @fragiola/query-builder generate:commands` rewrites it) |
| `pnpm check:layout` | the source layout check (`scripts/check-layout.ts`, from Dockable): every tracked name kebab-case, a package's `src/` root holds only its entries |
| `pnpm check:fix` | Biome check with auto-fix |
| `pnpm typecheck` | `pnpm -r typecheck` (TypeScript 7, no emit; the type fixtures of `packages/core/tests/types/` included; `examples/vue`: `vue-tsc` on TypeScript 6.0.3; `packages/angular`: `ngc` on TypeScript 6.0.3) |
| `pnpm test` | Vitest projects: `core` (node; jsdom per file with a docblock), `react` (jsdom: the contract, the render counts, the keyboard, drag and drop), `vue` (the same in jsdom with `@vue/test-utils`, templates compiled at runtime by Vue's full build, and a server render in node), `angular` (the same in jsdom, zoneless, the directives compiled by the Angular compiler through `@analogjs/vite-plugin-angular`), `examples-shared`, `examples-react` and `examples-vue` (the metadata, the themes and their contrast, the examples' contract; Vue's: the copies of React's styles, kit and vendored files), `playground`, and `site` (the repository's script tests) |
| `pnpm bench` | the hot paths' benches (`packages/core/tests/**/*.bench.ts`): a report of each median, never a gate |
| `pnpm build` | `pnpm -r build` (tsdown; ng-packagr for `packages/angular`), then `scripts/check-dts.ts` (no `any` in the built declarations) and `scripts/check-bundle.ts` (the bundle guard: the root carries no subpath's code, a subpath no other's, by source maps) |
| `pnpm size` | a report, never a gate: every public entry's min + gzip size with the chunks it imports (an ng-packagr bundle counts the sibling entries it imports, `internal` for the Angular root) and every built file's size: after `pnpm build` |
| `pnpm check:package` | builds the packages, packs them with pnpm, checks the packed `exports` are the repo's without the source condition (only `types`/`import`/`default`, targets in `dist` and in the tarball), runs `publint --strict` and `attw --profile esm-only`, fails on a package neither the core nor in `ADAPTERS`, checks each adapter pins the core exactly and runs its smoke app (a scratch app on the adapter's tarball only, typechecked, built and loaded by its dev server: React's a Vite + React app; Vue's a Vite + Vue app of single-file components, checked by `vue-tsc` against the published types, its pins examples/vue's; Angular's a zoneless Vite + Angular app of standalone components, checked by `ngc` with strict templates, its pins the Angular package's; `scripts/check-package.ts`) |
| `pnpm changeset` | adds a changeset: every PR that changes what a package ships (`changedFilePatterns` in `.changeset/config.json`) carries one; every package is in one `fixed` group (`@fragiola/*`) |
| `pnpm release:version` | `changeset version`: only the release workflow runs it (`.github/workflows/release.yml`). Releasing: `docs/releasing.md` |
| `pnpm e2e` | the Playwright suites of the playground and the examples apps |
| `pnpm site:export --base /query-builder --out <dir>` | the site export (contract v1.9), self-validated |
| `pnpm site:dev` | every framework's embed with hot reload on port 5198, under `/query-builder/embed/<framework>/`, for www in dev |

## CI

`.github/workflows/ci.yml` (its comment header describes every job) runs on pull requests and on a
manual run; a push to `main` runs no tests (main is what its PR tested), only the **Trigger www
build** job, which asks `fragiola/www` to rebuild fragiola.com (a `repository_dispatch` of type
`project-updated`, with the `WWW_DISPATCH_TOKEN` secret: a fine-grained token with Contents: read &
write on `fragiola/www`; without it the step is skipped, not failed). Every other job is
`if: github.event_name != 'push'` (Changesets: pull requests only), or needs one that is. Jobs:
**Checks** (`pnpm check`, `typecheck`, `test`, `build`, then the `size` and `bench` reports, their
tables in the job summary; neither fails for a size or a time), **Package** (`pnpm check:package`), **Changesets**
(`pnpm changeset status --since=origin/<base>`, skipped for `changeset-release/*`), **Changes**
(`fetch-depth: 2`, `node scripts/e2e-suites.ts`, tested by `site/tests/e2e-suites.test.ts`): none for
docs only (`site/docs/**`, `*.md`, `AGENTS.md`); `packages/react` or `examples/react`: the playground
and examples react; `packages/vue` or `examples/vue`: examples vue; `packages/angular` or
`examples/angular`: examples angular; any other path, and a manual run: every suite. It is an
allow-list of what may skip; the diff uses `--no-renames`. **E2E (playground)** and **E2E (examples
<framework>)** run in `mcr.microsoft.com/playwright:v<version>-noble` (`--user 1001`), its tag the
version of `@playwright/test` the apps pin (1.65.1), with no browser install. **Site export** runs `pnpm site:export --base /query-builder --out
"$RUNNER_TEMP/site-export"` once `site/export.ts` exists. `site/tests/ci-workflow.test.ts` checks the
jobs, the Checks steps, the trigger and its skip, and that every other job skips a push. Pushing a
change under `.github/workflows/` needs a token with the `workflow` scope, or a push over SSH.

## Releasing

**Releasing is a merge.** Changesets versions the four packages together (one `fixed` group) and
`.github/workflows/release.yml` publishes them over npm trusted publishing (OIDC, provenance, no
token) when the Version Packages PR is merged. A PR that changes what a package ships
(`changedFilePatterns` in `.changeset/config.json`) adds a changeset (`pnpm changeset`); while
`0.x`, a break is a `minor`, anything else a `patch`. Never run `npm`, `pnpm` or `changeset`
publish by hand: the stubs and `npm trust` of the first release are the maintainer's steps
(`docs/releasing.md`, which also covers adding a package and a failed publish).

## Repository layout

```
packages/angular/   @fragiola/query-builder-angular  src/lib/directives/, src/lib/inject/ (the injection functions),
                                              internal/ (the shared entry: tokens, the node store, a part's
                                              wiring), one folder per subpath (an ng-packagr secondary entry),
                                              scripts/check-dist.ts
packages/vue/       @fragiola/query-builder-vue    src/components/ (the primitives, render functions), composables/, utils/
                                              (the node store, render, primitive, memo-slot), one folder per subpath
packages/react/     @fragiola/query-builder-react  src/components/ (the primitives), hooks/ (the part hooks),
                                              utils/ (the node store, use-render, merge-props), one folder per
                                              subpath (drag-and-drop, format/<format>, parse/<format>)
packages/core/      @fragiola/query-builder   src/<domain>/ (document, config, commands, model, state, validation,
                                              engine, parts, features) and one folder per subpath
                                              (features/drag-and-drop, format/<format>, parse/<format>);
                                              tests/ mirroring src/, tests/types/ (type fixtures), tests/guard.test.ts,
                                              *.bench.ts beside the tests of their hot path
apps/playground/    playground (private)      src/ (the shell, scenarios/), fixtures/bare/, e2e/
examples/shared/    examples-shared (private) src/meta/, src/themes/, src/embed/, scripts/, e2e/, tests/
examples/react/     examples-react (private)  src/examples/<slug>/ and _kit/, src/components/ (vendored Fragiola UI),
                                              src/embed/, scripts/vendor-fragiola.ts, tests/
examples/angular/   examples-angular (private) src/examples/<slug>/ (index.ts, sibling components, React's styles.ts) and
                                              _kit/, src/components/ (Calendar's Angular kit), src/embed/, tests/
examples/vue/       examples-vue (private)    src/examples/<slug>/ (index.vue, sibling SFCs, React's styles.ts) and _kit/,
                                              src/components/ (the kit over Reka UI), src/embed/, tests/
site/               site                      export.ts, dev.ts, dev-proxy.ts, contract.ts, sources.ts, project.json,
                                              examples.json, docs/ (the pages; api/commands.mdx generated),
                                              tests/ (the script tests: layout, e2e selection, CI workflow, size report,
                                              bundle guard, package check); docs/api/commands.mdx (generated)
scripts/                                      check-layout, check-dts, check-bundle, check-package, e2e-suites,
                                              source-condition, built-files, size-report
.changeset/                                   config.json and the pending changesets (one `fixed` group)
.github/workflows/ci.yml                      Checks, Package, Changesets, Changes, E2E, Site export, Trigger www build
.github/workflows/release.yml                 Version Packages PR, then pack, check --tarballs and publish over
                                              OIDC from the `npm` environment
docs/releasing.md                             the release runbook
```

## Provenance

`../references/react-querybuilder` (**v8.29.0, MIT**, "Copyright (c) 2024 Jake Boone and other
contributors") is a **read-only behaviour reference**: its features, behaviour, edge cases, tests
and issues are studied; **no code is copied, ported, adapted or translated** from it — no files,
types, tests, CSS, docs text, and no API taken as is (the user's rule, ground rule 1 of Epic #5,
`../guidelines/architecture/core-and-adapters.md#upstream-references`). Every algorithm (the model,
the inference, the formatters and the parsers) is written fresh from the behaviour understood and
the guidelines; its tests and issues describe behaviour that our own tests reproduce.

- **Taken as behaviour:** nested groups of rules with combinators, `not` groups, fields with
  datatypes and the operators and default values that follow from them, value sources (a value or
  another field), option groups, `maxLevels`, cloning, shifting, grouping and ungrouping,
  disabling (locking) a subtree, muting a node out of the exports, validation results that never
  block, and the escaping edge cases of its formatters (quotes, backslashes per dialect, `LIKE`
  wildcards, `between` bounds with commas and in the wrong order) and parsers.
- **Left behind on purpose:** immer and Redux (a plain immutable model and a command bus instead),
  the styled UI and its many component packages (headless parts instead), every formatter in the
  root entry and its 28 formats (four formatters and three parsers, each on its own subpath),
  joined-string values as the stored form for multi-value operators (arrays: a joined string is
  read, Epic #26, never written), text and translations, the
  independent-combinators form, and its drag-and-drop dependency (`react-dnd`; Pointer Events
  instead).

Code reused from another Fragiola project carries the lighter header
`// From Calendar (fragiola/calendar, <path>), same author and licence.` (or Dockable's, Tree's).

## Conventions

- Biome: 4-space indent, double quotes, LF, trailing newline, organized imports.
- **Source layout** (`../guidelines/repository.md#source-layout`; `pnpm check:layout` enforces
  it): every file and folder name is kebab-case (the kebab-case of its main export); the root of a
  package's `src/` holds only its entries (`index.ts`, ...); the core has one folder per domain and
  one per subpath, and its `tests/` mirror `src/`. An entry imports each module directly: no barrel
  files.
- A helper lives in the domain folder that uses it, and moves to a shared folder only when two
  domains need it.
- TypeScript strict with `noUncheckedIndexedAccess` and `verbatimModuleSyntax`. Do not relax it.
- Pin dependencies to exact versions published at least 7 days ago (`npm view <pkg> time`).
- Commits are gitmoji-conventional: `✨ feat(core): …`, `🐛 fix(core): …`, `✅ test(core): …`,
  `🔧 chore: …`, `👷 ci: …`, `📝 docs: …`. Branches `<type>/epic-<n>-…`, worktrees under
  `.worktrees/`.
- Code, docs, commit messages, issues and pull requests in English.
- Every exported member has a one-line `/** … */`; a file opens with a `//` header when its
  purpose or a design choice is not obvious from its name.

## Type safety

- **No `any` in public types.** The guard test checks the core's exported declarations, and
  `pnpm build` checks every package's emitted `.d.ts` (`scripts/check-dts.ts`).
- **Result objects, not throws**, for anything a caller can get wrong: a command returns
  `{ ok: true, value } | { ok: false, error }`; only loading an invalid document throws
  (`QueryBuilderValidationError`).
- **Schemas and types are tested together**: every command's payload and result schema, and the
  document schema, is checked equal to its TypeScript type (`packages/core/tests/types/`).

## Code quality

Every change keeps the packages small, simple and fast. Before writing code:

- **Reuse first.** Logic needed twice becomes one function.
- **The core grows only for the query builder's own job.** Labels, announcement text,
  persistence and controls are the app's.
- **Simple over clever.** No flag that duplicates other state, no defensive branch that cannot
  happen, no wrapper with a single caller unless its name says something the code does not.
- **Hot paths allocate nothing they do not need**: an edit touches the path to its node, a drag
  frame reads no layout.
- **Light as a habit, not a limit.** No numeric size or timing limit and no size gate: `pnpm size`
  and `pnpm bench` are reports to look at. A change that adds weight is the simplest way to do it.
- **Tests share their setup**, never a copy.
