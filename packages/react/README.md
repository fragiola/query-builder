# @fragiola/query-builder-react

The React adapter of [Fragiola Query Builder](https://fragiola.com/query-builder): composable,
headless primitives (`QueryBuilder.Root`, `Group`, `Rules`, `Empty`, `Rule`, `Handle`,
`Combinator`, `Not`, and `DropIndicator` on `/drag-and-drop`) and part hooks (`useRuleField`, `useRuleOperator`,
`useRuleValue`, `useRuleValueSource`, `useGroupCombinator`, `useGroup`, `useRule`,
`useQueryBuilder`) over `@fragiola/query-builder`, which it re-exports whole, with the core's
formatters and parsers on the same subpaths. Every part subscribes to its own node: typing in a
rule's value re-renders that value's control only. It ships no CSS, no text and no controls of its
own: the inputs and selects are yours, wired by the part hooks.

```sh
pnpm add @fragiola/query-builder-react
```

Documentation: **<https://fragiola.com/query-builder>**. ESM only.

MIT licence.
