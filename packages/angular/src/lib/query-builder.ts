import { QueryBuilderChildTemplate } from "./directives/child.directive";
import { QueryBuilderCombinator } from "./directives/combinator.directive";
import { QueryBuilderEmpty } from "./directives/empty.directive";
import { QueryBuilderField } from "./directives/field.directive";
import { QueryBuilderGroup } from "./directives/group.directive";
import { QueryBuilderHandle } from "./directives/handle.directive";
import { QueryBuilderItem } from "./directives/item.directive";
import { QueryBuilderNot } from "./directives/not.directive";
import { QueryBuilderOperator } from "./directives/operator.directive";
import { QueryBuilderRoot } from "./directives/root.directive";
import { QueryBuilderRule } from "./directives/rule.directive";
import { QueryBuilderRules } from "./directives/rules.directive";
import { QueryBuilderValue } from "./directives/value.directive";
import { QueryBuilderValueSource } from "./directives/value-source.directive";

/**
 * Every directive of the query builder, for a component's `imports`
 * (`imports: [QUERY_BUILDER]`): the parts (`queryBuilderRoot`, `queryBuilderGroup`,
 * `queryBuilderRules`, `*queryBuilderChild`, `queryBuilderItem`, `*queryBuilderEmpty`,
 * `queryBuilderRule`, `queryBuilderHandle`, `queryBuilderCombinator`, `queryBuilderNot`) and the
 * controls
 * (`queryBuilderField`, `queryBuilderOperator`, `queryBuilderValue`, `queryBuilderValueSource`).
 * `DropIndicator` comes from `@fragiola/query-builder-angular/drag-and-drop`.
 */
export const QUERY_BUILDER = [
    QueryBuilderRoot,
    QueryBuilderGroup,
    QueryBuilderRules,
    QueryBuilderChildTemplate,
    QueryBuilderItem,
    QueryBuilderEmpty,
    QueryBuilderRule,
    QueryBuilderHandle,
    QueryBuilderCombinator,
    QueryBuilderNot,
    QueryBuilderField,
    QueryBuilderOperator,
    QueryBuilderValue,
    QueryBuilderValueSource,
] as const;
