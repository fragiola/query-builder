import { ChangeDetectionStrategy, Component } from "@angular/core";
import {
    createQueryBuilderModel,
    QUERY_BUILDER,
} from "@fragiola/query-builder-angular";
import { COMBINATOR_LABELS } from "../_kit/fields";
import { AddRule } from "./add-rule";
import { LIST_FIELDS, LIST_QUERY } from "./data";
import { EmptyState } from "./empty-state";
import { RuleRow } from "./rule-row";
import * as styles from "./styles";
import { ValuesView } from "./values-view";

// Operators that take more than one value hold an array (D1), never a joined string: `between`
// and `notBetween` two bounds, `in` and `notIn` a list. `injectRuleValue` says how many
// (`state().arity`: 1, 2 or "n") and the app picks the control: two inputs for the bounds, a
// checkbox per option for a select's list (`state().editor` is `multiselect`), chips for a list of
// typed words or numbers. Changing the operator gives the rule a value of the new shape.
@Component({
    selector: "example-multi-value",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER, AddRule, RuleRow, ValuesView, EmptyState],
    template: `
        <div [queryBuilderRoot]="model" [class]="styles.root">
            <div queryBuilderGroup aria-label="Query" [class]="styles.group">
                <div [class]="styles.header">
                    <button queryBuilderCombinator #c="queryBuilderCombinator" [class]="styles.combinator">
                        {{ labels[c.state().combinator] }}
                    </button>
                    <add-rule />
                </div>
                <div queryBuilderRules [class]="styles.rules">
                    <!-- one view per child, created once: called again only for a new child -->
                    <div *queryBuilderChild="let child" [queryBuilderItem]="child">
                        <rule-row [nodeId]="child.id" />
                    </div>
                </div>
                <div *queryBuilderEmpty [class]="styles.emptyState">
                    <empty-state />
                </div>
            </div>
            <values-view [model]="model" />
        </div>
    `,
})
export default class MultiValue {
    protected readonly styles = styles;
    protected readonly labels = COMBINATOR_LABELS;
    protected readonly model = createQueryBuilderModel(LIST_QUERY, {
        fields: LIST_FIELDS,
    });
}
