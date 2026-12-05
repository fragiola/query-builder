# @fragiola/query-builder-angular

The Angular adapter of [Fragiola Query Builder](https://fragiola.com/query-builder): standalone,
zoneless attribute directives you put on your own elements (`QUERY_BUILDER`: `[queryBuilderRoot]`,
`[queryBuilderGroup]`, `[queryBuilderRules]` with its `*queryBuilderChild` template and
`[queryBuilderItem]`, the empty state `*queryBuilderEmpty`, `[queryBuilderRule]`, `[queryBuilderHandle]`, `[queryBuilderCombinator]`,
`[queryBuilderNot]`, the controls `[queryBuilderField]`, `[queryBuilderOperator]`,
`[queryBuilderValue]`, `[queryBuilderValueSource]`, and `*queryBuilderDropIndicator` on
`/drag-and-drop`) and injection functions (`injectRuleField`, `injectRuleOperator`,
`injectRuleValue`, `injectRuleValueSource`, `injectGroupCombinator`, `injectGroup`, `injectRule`,
`injectQueryBuilder`) over `@fragiola/query-builder`, which it re-exports whole, with the core's
formatters and parsers on the same subpaths. Every part reads its own node through signals, and the
query never enters Angular's reactivity: typing in a rule's value renders that value's control
only. It ships no CSS, no text and no controls of its own: the inputs and selects are yours.

```sh
pnpm add @fragiola/query-builder-angular
```

Documentation: **<https://fragiola.com/query-builder>**. ESM only.

MIT licence.
