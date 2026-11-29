---
"@fragiola/query-builder-react": minor
---

The React adapter: the `QueryBuilder` primitives (`Root`, `Group`, `Rules` with a children function per child, `Rule`, `Handle`, `Combinator`, `Not`) and the part hooks of the controls (`useRuleField`, `useRuleOperator`, `useRuleValue`, `useRuleValueSource`, `useGroupCombinator`, each `{ state, props, set }`), plus `useGroup`, `useRule` and `useQueryBuilder`. Each part subscribes to its own node: an edit re-renders only the parts it changed, a focus move only the two handles. `DropIndicator` and `dragAndDrop()` on `/drag-and-drop`; the core re-exported whole, with its formatters, parsers and command descriptions on the same subpaths.
