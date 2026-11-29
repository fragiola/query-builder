// The whole core, so that a React app installs and imports one package. A local export would
// silently shadow a core name of the same spelling: tests/index.test.ts fails on one.
export * from "@fragiola/query-builder";
export type { CombinatorProps } from "./components/combinator";
export type { EmptyProps, EmptyState } from "./components/empty";
export type { GroupProps } from "./components/group";
export type { HandleProps, HandleState } from "./components/handle";
export type { NotProps, NotState } from "./components/not";
export type { RootProps, RootState } from "./components/root";
export type { RuleProps } from "./components/rule";
export type {
    ItemState,
    QueryBuilderChild,
    RulesProps,
    RulesState,
} from "./components/rules";
export type { ControlResult } from "./hooks/internal";
export {
    type GroupState,
    type UseGroupResult,
    useGroup,
} from "./hooks/use-group";
export {
    type GroupCombinatorState,
    useGroupCombinator,
} from "./hooks/use-group-combinator";
export {
    type UseQueryBuilderResult,
    useQueryBuilder,
} from "./hooks/use-query-builder";
export { type RuleState, type UseRuleResult, useRule } from "./hooks/use-rule";
export { type RuleFieldState, useRuleField } from "./hooks/use-rule-field";
export {
    type RuleOperatorState,
    useRuleOperator,
} from "./hooks/use-rule-operator";
export { type RuleValueState, useRuleValue } from "./hooks/use-rule-value";
export {
    type RuleValueSourceState,
    useRuleValueSource,
} from "./hooks/use-rule-value-source";
export * as QueryBuilder from "./parts";
export type {
    ButtonPrimitiveProps,
    DivPrimitiveProps,
    PrimitiveProps,
    RenderedProps,
    RenderProp,
} from "./utils/use-render";
