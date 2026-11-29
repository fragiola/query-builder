// The whole core, so that an Angular app installs and imports one package. A local export would
// silently shadow a core name of the same spelling: tests/index.test.ts fails on one.
export * from "@fragiola/query-builder";
export type {
    ControlResult,
    QueryBuilderContext,
    QueryBuilderInstance,
} from "@fragiola/query-builder-angular/internal";
export {
    type QueryBuilderChild,
    type QueryBuilderChildContext,
    QueryBuilderChildTemplate,
} from "./lib/directives/child.directive";
export { QueryBuilderCombinator } from "./lib/directives/combinator.directive";
export {
    type EmptyContext,
    type EmptyState,
    QueryBuilderEmpty,
} from "./lib/directives/empty.directive";
export { QueryBuilderField } from "./lib/directives/field.directive";
export { QueryBuilderGroup } from "./lib/directives/group.directive";
export {
    type HandleState,
    QueryBuilderHandle,
} from "./lib/directives/handle.directive";
export { QueryBuilderItem } from "./lib/directives/item.directive";
export { type NotState, QueryBuilderNot } from "./lib/directives/not.directive";
export { QueryBuilderOperator } from "./lib/directives/operator.directive";
export {
    QueryBuilderRoot,
    type RootState,
} from "./lib/directives/root.directive";
export { QueryBuilderRule } from "./lib/directives/rule.directive";
export {
    QueryBuilderRules,
    type RulesState,
} from "./lib/directives/rules.directive";
export { QueryBuilderValue } from "./lib/directives/value.directive";
export { QueryBuilderValueSource } from "./lib/directives/value-source.directive";
export {
    type GroupState,
    type InjectGroupResult,
    injectGroup,
} from "./lib/inject/inject-group";
export {
    type GroupCombinatorState,
    injectGroupCombinator,
} from "./lib/inject/inject-group-combinator";
export {
    type InjectQueryBuilderResult,
    injectQueryBuilder,
} from "./lib/inject/inject-query-builder";
export {
    type InjectRuleResult,
    injectRule,
    type RuleState,
} from "./lib/inject/inject-rule";
export {
    injectRuleField,
    type RuleFieldState,
} from "./lib/inject/inject-rule-field";
export {
    injectRuleOperator,
    type RuleOperatorState,
} from "./lib/inject/inject-rule-operator";
export {
    injectRuleValue,
    type RuleValueState,
} from "./lib/inject/inject-rule-value";
export {
    injectRuleValueSource,
    type RuleValueSourceState,
} from "./lib/inject/inject-rule-value-source";
export type { NodeIdInput } from "./lib/inject/internal";
export { QUERY_BUILDER } from "./lib/query-builder";
