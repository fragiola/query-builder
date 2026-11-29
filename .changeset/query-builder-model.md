---
"@fragiola/query-builder": minor
---

The query model: `createQueryBuilderModel(json, { fields, operators, combinators, maxLevels, validator, createId })` loads a `{ version: 1, query }` document (its JSON Schema, `validateQuery`, `QueryBuilderValidationError`), infers operators, default values and editors from each field's datatype, edits it through seventeen commands with JSON Schemas (`run`, `can`, `check`, `dispatch`, middleware, events, atomic `batch`), and reports validation as data. `describedCommands(model)` from `@fragiola/query-builder/command-descriptions` adds each command's description for assistants.
