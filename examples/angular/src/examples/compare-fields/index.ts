import { ChangeDetectionStrategy, Component } from "@angular/core";
import {
    createQueryBuilderModel,
    QUERY_BUILDER,
} from "@fragiola/query-builder-angular";
import { COMBINATOR_LABELS } from "../_kit/fields";
import { AddRule } from "./add-rule";
import { ORDER_FIELDS, ORDER_QUERY } from "./data";
import { EmptyState } from "./empty-state";
import { RuleRow } from "./rule-row";
import { SqlOutput } from "./sql-output";
import * as styles from "./styles";

// A rule compares its field with a value, or with another field. A field that allows both
// (`valueSources: ["value", "field"]`) gets a source control (`queryBuilderValueSource`, running
// `rule.set-value-source`); with the `field` source, the value is a field's name, and
// `injectRuleValue` offers the field's `comparableFields` as its options (`state().editor` is
// `select`). The SQL below shows the difference: a parameter, or a column.
@Component({
    selector: "example-compare-fields",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER, AddRule, RuleRow, SqlOutput, EmptyState],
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
            <sql-output [model]="model" />
        </div>
    `,
})
export default class CompareFields {
    protected readonly styles = styles;
    protected readonly labels = COMBINATOR_LABELS;
    protected readonly model = createQueryBuilderModel(ORDER_QUERY, {
        fields: ORDER_FIELDS,
    });
}
