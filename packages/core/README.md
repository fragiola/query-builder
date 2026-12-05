# @fragiola/query-builder

The framework-free core of [Fragiola Query Builder](https://fragiola.com/query-builder): a
headless, accessible query builder. It holds the query document (nested groups of rules) and its
JSON Schemas, the model and its commands, the fields and operators configuration, validation as
data, and the engine that binds one query builder on screen to the DOM (keyboard, focus, drag and
drop). Formatters (SQL, MongoDB, JsonLogic, CEL) and parsers (SQL, JsonLogic, MongoDB) are pure
functions on their own subpaths. It ships no CSS, no text and no framework code: the React, Vue
and Angular adapters render it.

```sh
pnpm add @fragiola/query-builder
```

Documentation: **<https://fragiola.com/query-builder>**. ESM only.

MIT licence.
