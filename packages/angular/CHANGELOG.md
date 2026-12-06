# @fragiola/query-builder-angular

## 0.1.1

### Patch Changes

- Updated dependencies [[`5f5bca8`](https://github.com/fragiola/query-builder/commit/5f5bca88dc02badd20a60a48f2e319dc8333c90e)]:
  - @fragiola/query-builder@0.1.1

## 0.1.0

### Minor Changes

- [#19](https://github.com/fragiola/query-builder/pull/19) [`2f0af97`](https://github.com/fragiola/query-builder/commit/2f0af977809e54e5b931c2651772c5c452309d94) Thanks [@maurodesouza](https://github.com/maurodesouza)! - `@fragiola/query-builder-angular`, the Angular adapter (zoneless): standalone attribute directives on the app's own elements (`QUERY_BUILDER`: `[queryBuilderRoot]`, `[queryBuilderGroup]`, `[queryBuilderRules]` with its `*queryBuilderChild` template and `[queryBuilderItem]`, `[queryBuilderRule]`, `[queryBuilderHandle]`, `[queryBuilderCombinator]`, `[queryBuilderNot]`, and the controls `[queryBuilderField]`, `[queryBuilderOperator]`, `[queryBuilderValue]`, `[queryBuilderValueSource]`), each part's `state()` through `exportAs`, the injection functions (`injectRuleField`, `injectRuleOperator`, `injectRuleValue`, `injectRuleValueSource`, `injectGroupCombinator`, `injectGroup`, `injectRule`, `injectQueryBuilder`), per-node signals so an edit renders only what it touched, a change rendered before the next task, `*queryBuilderDropIndicator` on `/drag-and-drop`, and the core re-exported whole with its subpaths mirrored.

- [#27](https://github.com/fragiola/query-builder/pull/27) [`6f61228`](https://github.com/fragiola/query-builder/commit/6f61228c64aaac5ae61bf69ae0d532e9d01b5ce2) Thanks [@maurodesouza](https://github.com/maurodesouza)! - An empty state for a group with no children: `QueryBuilder.Empty` in React and Vue, `*queryBuilderEmpty` in Angular (in `QUERY_BUILDER`), render your content (a message, "Add rule") only while their group has no children, beside its `Rules`, with no text or role of their own. Each defaults to the enclosing group, else the root, and takes a `nodeId`; it re-renders only when the group's emptiness changes. The core's `get("part-attributes-by", { part: "empty", nodeId })` gives its attributes (`data-query-builder-part="empty"`, the group's `data-node-id` and `data-query-builder-path`, `data-disabled`).

### Patch Changes

- [#31](https://github.com/fragiola/query-builder/pull/31) [`acd8782`](https://github.com/fragiola/query-builder/commit/acd8782977409ebd8b37b083108c93581e770e14) Thanks [@maurodesouza](https://github.com/maurodesouza)! - The READMEs say how to install each package and link the documentation on fragiola.com.
- Updated dependencies [[`e85d45b`](https://github.com/fragiola/query-builder/commit/e85d45bb2bb6eda0d97845ed18acdee409c384c6), [`2ba76d1`](https://github.com/fragiola/query-builder/commit/2ba76d159558a431036ad531e4abf75af6eba4e3), [`6f61228`](https://github.com/fragiola/query-builder/commit/6f61228c64aaac5ae61bf69ae0d532e9d01b5ce2), [`353a5f8`](https://github.com/fragiola/query-builder/commit/353a5f8694983856164c5f30e2de27f4edc97554), [`d9fa36c`](https://github.com/fragiola/query-builder/commit/d9fa36cbd996ca6746e87e6773a7636959139127), [`99a128f`](https://github.com/fragiola/query-builder/commit/99a128f6a4bdde66b026823e0e6ce0af91d89c56), [`74a19c5`](https://github.com/fragiola/query-builder/commit/74a19c57f6123ac01927dcceaf1282e395054369), [`c5845a0`](https://github.com/fragiola/query-builder/commit/c5845a0d1201897d5e6cf85895f2e045e67d4b6c), [`acd8782`](https://github.com/fragiola/query-builder/commit/acd8782977409ebd8b37b083108c93581e770e14), [`7e5d8bb`](https://github.com/fragiola/query-builder/commit/7e5d8bb0698cbdb1840a2df2792592ba19c2706d)]:
  - @fragiola/query-builder@0.1.0
