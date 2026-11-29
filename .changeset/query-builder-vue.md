---
"@fragiola/query-builder-vue": minor
---

`@fragiola/query-builder-vue`, the Vue 3.5 adapter: the `QueryBuilder` primitives (`Root`, `Group`, `Rules`, `Rule`, `Handle`, `Combinator`, `Not`, and `DropIndicator` on `/drag-and-drop`) as render functions with `as` and the `#render` scoped slot, the default scoped slot of `Rules` for the recursion (`v-slot="{ child }"`, a stable `{ id, type }`), `@announce` on the root, and the composables `useRuleField`, `useRuleOperator`, `useRuleValue`, `useRuleValueSource`, `useGroupCombinator` (`{ state, props, set }`), `useGroup`, `useRule` (`{ state, props }`) and `useQueryBuilder`. Per-node subscriptions on shallow refs, the query kept out of Vue's reactivity: typing in a value re-renders that value's control only. The core is re-exported whole, its subpaths mirrored.
