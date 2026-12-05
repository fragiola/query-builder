# @fragiola/query-builder-vue

The Vue adapter of [Fragiola Query Builder](https://fragiola.com/query-builder): composable,
headless Vue 3.5 primitives (`QueryBuilder.Root`, `Group`, `Rules`, `Empty`, `Rule`, `Handle`,
`Combinator`, `Not`, and `DropIndicator` on `/drag-and-drop`) and composables (`useRuleField`, `useRuleOperator`,
`useRuleValue`, `useRuleValueSource`, `useGroupCombinator`, `useGroup`, `useRule`,
`useQueryBuilder`) over `@fragiola/query-builder`, which it re-exports whole, with the core's
formatters and parsers on the same subpaths. Every part subscribes to its own node, and the query
never enters Vue's reactivity: typing in a rule's value re-renders that value's control only. It
ships no CSS, no text and no controls of its own: the inputs and selects are yours, wired by the
composables (`v-bind="props"`).

```sh
pnpm add @fragiola/query-builder-vue
```

Documentation: **<https://fragiola.com/query-builder>**. ESM only.

MIT licence.
