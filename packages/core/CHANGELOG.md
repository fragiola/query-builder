# @fragiola/query-builder

## 0.1.1

### Patch Changes

- [#36](https://github.com/fragiola/query-builder/pull/36) [`5f5bca8`](https://github.com/fragiola/query-builder/commit/5f5bca88dc02badd20a60a48f2e319dc8333c90e) Thanks [@maurodesouza](https://github.com/maurodesouza)! - Fixes from a review of 0.1.0, in the core's formatters, parsers and engine:
  
  - A null check (`null`, `notNull`) on a rule that still carries a `field` value source from an earlier operator is written by every format (`"a" IS NULL`), instead of skipped as `unknown-field`.
  - `formatCel` writes a `between` / `notBetween` of two fields (`a >= b && a <= c`) instead of always skipping it.
  - `parseSql` reads an `IN` list of fields (`"a" IN ("b", "c")`, as `formatSql` writes it) as an `in` rule with a `field` value source; a list that mixes values and fields is an issue.
  - `formatJsonLogic` writes `endsWith ""` as a form that is true for every text (the empty start), instead of one that matched nothing.
  - `parseMongoDb` answers a field compared with an empty document (`{ a: {} }`) with an issue, instead of reading it as the match-all.
  - The engine's `flush` does no handle lookup when no node waits for the focus, so mounting many handles no longer scans every handle once per mount.

## 0.1.0

### Minor Changes

- [#16](https://github.com/fragiola/query-builder/pull/16) [`353a5f8`](https://github.com/fragiola/query-builder/commit/353a5f8694983856164c5f30e2de27f4edc97554) Thanks [@maurodesouza](https://github.com/maurodesouza)! - The engine: `createQueryBuilderEngine(model, { features })` gives adapters the structure's roving focus (Up/Down/Home/End/Left/Right over the node handles), focus after adds and removals, announcements as data and every part's attributes (`data-query-builder-part`, `data-query-builder-path`, roles). `dragAndDrop()` from `@fragiola/query-builder/drag-and-drop` moves nodes by pointer (rects measured once, frames batched) and by keyboard (Space, arrows, Enter, Escape), through `node.move`, or copies them with a modifier.

- [#16](https://github.com/fragiola/query-builder/pull/16) [`d9fa36c`](https://github.com/fragiola/query-builder/commit/d9fa36cbd996ca6746e87e6773a7636959139127) Thanks [@maurodesouza](https://github.com/maurodesouza)! - Formatters and parsers on their own subpaths, pure and zero-dependency: `formatSql` (`/format/sql`, parameterized by default, five dialects, only configured fields, `LIKE … ESCAPE`), `formatMongoDb`, `formatJsonLogic` and `formatCel`, and `parseSql`, `parseJsonLogic` and `parseMongoDb`, each skipping or reporting what it cannot write or read instead of throwing.

- [#16](https://github.com/fragiola/query-builder/pull/16) [`99a128f`](https://github.com/fragiola/query-builder/commit/99a128f6a4bdde66b026823e0e6ce0af91d89c56) Thanks [@maurodesouza](https://github.com/maurodesouza)! - The `@fragiola/query-builder` package: ESM only, side-effect free, zero runtime dependencies.

- [#16](https://github.com/fragiola/query-builder/pull/16) [`c5845a0`](https://github.com/fragiola/query-builder/commit/c5845a0d1201897d5e6cf85895f2e045e67d4b6c) Thanks [@maurodesouza](https://github.com/maurodesouza)! - The query model: `createQueryBuilderModel(json, { fields, operators, combinators, maxLevels, validator, createId })` loads a `{ version: 1, query }` document (its JSON Schema, `validateQuery`, `QueryBuilderValidationError`), infers operators, default values and editors from each field's datatype, edits it through seventeen commands with JSON Schemas (`run`, `can`, `check`, `dispatch`, middleware, events, atomic `batch`), and reports validation as data. `describedCommands(model)` from `@fragiola/query-builder/command-descriptions` adds each command's description for assistants.

### Patch Changes

- [#17](https://github.com/fragiola/query-builder/pull/17) [`e85d45b`](https://github.com/fragiola/query-builder/commit/e85d45bb2bb6eda0d97845ed18acdee409c384c6) Thanks [@maurodesouza](https://github.com/maurodesouza)! - `dragAndDrop()` starts a drag from a press on what is inside a handle (its icon), not only on the handle element itself.

- [#18](https://github.com/fragiola/query-builder/pull/18) [`2ba76d1`](https://github.com/fragiola/query-builder/commit/2ba76d159558a431036ad531e4abf75af6eba4e3) Thanks [@maurodesouza](https://github.com/maurodesouza)! - **An empty group is no condition:** every formatter leaves out a group with nothing to write (no rules, or every rule muted or skipped), negated or not, whatever its combinator, so an unfinished `or` group no longer empties the result: `formatSql` of `and(age > 3, or())` is `"age" > ?` with `[3]`. An empty query writes the format's match-all (`1 = 1`, `{}`, `true`), with either combinator. An `in` or `notIn` rule with an empty list is left out and reported as `invalid-value`. No formatter writes a constant false any more (`1 = 0`, `{ $nor: [{}] }`, `false`): this changes the meaning of the output for an empty `or`, which matched nothing. Nothing was published to npm yet. `parseSql` reads `1 = 1`, `parseMongoDb` `{}` and `parseJsonLogic` `true` as the empty query (left out inside a group); a constant false is an issue, no longer an empty `or`.

- [#27](https://github.com/fragiola/query-builder/pull/27) [`6f61228`](https://github.com/fragiola/query-builder/commit/6f61228c64aaac5ae61bf69ae0d532e9d01b5ce2) Thanks [@maurodesouza](https://github.com/maurodesouza)! - An empty state for a group with no children: `QueryBuilder.Empty` in React and Vue, `*queryBuilderEmpty` in Angular (in `QUERY_BUILDER`), render your content (a message, "Add rule") only while their group has no children, beside its `Rules`, with no text or role of their own. Each defaults to the enclosing group, else the root, and takes a `nodeId`; it re-renders only when the group's emptiness changes. The core's `get("part-attributes-by", { part: "empty", nodeId })` gives its attributes (`data-query-builder-part="empty"`, the group's `data-node-id` and `data-query-builder-path`, `data-disabled`).

- [#27](https://github.com/fragiola/query-builder/pull/27) [`74a19c5`](https://github.com/fragiola/query-builder/commit/74a19c57f6123ac01927dcceaf1282e395054369) Thanks [@maurodesouza](https://github.com/maurodesouza)! - A multi-value rule whose value is a comma-joined string (`between` `"1,5"`, `in` `"a, b ,c"`, as older documents and other tools store it) is read as its list: the model splits it, trims each part and types it by the field's datatype (`"1,5"` on a number field is `[1, 5]`, and valid) at load and in `rule.add`, `rule.set-value` (so `dispatch`) and `rule.set-operator`, and every formatter writes it like its array form (`formatSql` of a `between` `"1,5"` is `BETWEEN ? AND ?` with `[1, 5]`). `rule.set-value` no longer refuses `"1,5"` for a `between`; a string that is not exactly two bounds (`"1 and 5"`) is still refused, and still invalid in a loaded document. `get("query-json")` of such a document gives the arrays. The separator is a comma only: store a text bound that holds a comma as an array.

- [#31](https://github.com/fragiola/query-builder/pull/31) [`acd8782`](https://github.com/fragiola/query-builder/commit/acd8782977409ebd8b37b083108c93581e770e14) Thanks [@maurodesouza](https://github.com/maurodesouza)! - The READMEs say how to install each package and link the documentation on fragiola.com.

- [#17](https://github.com/fragiola/query-builder/pull/17) [`7e5d8bb`](https://github.com/fragiola/query-builder/commit/7e5d8bb0698cbdb1840a2df2792592ba19c2706d) Thanks [@maurodesouza](https://github.com/maurodesouza)! - `parseSql` no longer reads an unquoted keyword (`AND`, `OR`, `NOT`, `IN`, `BETWEEN`, `LIKE`, `IS`, `ESCAPE`) as a column: `age > AND` is an issue ("expected a value"), not a comparison with a field named `AND`. A quoted one (`"and"`) is still a column.
