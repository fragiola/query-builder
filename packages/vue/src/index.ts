// The whole core, so that a Vue app installs and imports one package. A local export would
// silently shadow a core name of the same spelling: tests/index.test.ts fails on one.
export * from "@fragiola/query-builder";
export type {
    CombinatorProps,
    CombinatorSlots,
} from "./components/combinator";
export type {
    EmptyProps,
    EmptySlots,
    EmptyState,
} from "./components/empty";
export type { GroupProps, GroupSlots } from "./components/group";
export type {
    HandleProps,
    HandleSlots,
    HandleState,
} from "./components/handle";
export type { NotProps, NotSlots, NotState } from "./components/not";
export type {
    RootEmits,
    RootProps,
    RootSlots,
    RootState,
} from "./components/root";
export type { RuleProps, RuleSlots } from "./components/rule";
export type {
    ItemState,
    QueryBuilderChild,
    RulesProps,
    RulesSlots,
    RulesState,
} from "./components/rules";
export type { ControlResult } from "./composables/internal";
export {
    type GroupState,
    type UseGroupResult,
    useGroup,
} from "./composables/use-group";
export {
    type GroupCombinatorState,
    useGroupCombinator,
} from "./composables/use-group-combinator";
export {
    type UseQueryBuilderResult,
    useQueryBuilder,
} from "./composables/use-query-builder";
export {
    type RuleState,
    type UseRuleResult,
    useRule,
} from "./composables/use-rule";
export {
    type RuleFieldState,
    useRuleField,
} from "./composables/use-rule-field";
export {
    type RuleOperatorState,
    useRuleOperator,
} from "./composables/use-rule-operator";
export {
    type RuleValueState,
    useRuleValue,
} from "./composables/use-rule-value";
export {
    type RuleValueSourceState,
    useRuleValueSource,
} from "./composables/use-rule-value-source";
export * as QueryBuilder from "./parts";
export type {
    PrimitiveProps,
    QueryBuilderComponent,
    SlotFunction,
} from "./utils/primitive";
export type { AsProp, RenderSlot, RenderSlotProps } from "./utils/render";
