import { ChangeDetectionStrategy, Component } from "@angular/core";
import {
    createQueryBuilderModel,
    QUERY_BUILDER,
} from "@fragiola/query-builder-angular";
import { COMBINATOR_LABELS } from "../_kit/fields";
import { AddRule } from "./add-rule";
import { TYPED_FIELDS, TYPED_QUERY } from "./data";
import { EmptyState } from "./empty-state";
import { RuleRow } from "./rule-row";
import * as styles from "./styles";

// One field of each datatype. A field's `datatype` decides what the package offers its rule: the
// operators (`queryBuilderOperator`'s `state().operators`, the field's own list here) and the kind
// of value control (`injectRuleValue`'s `state().editor`: `text`, `number`, `date`, `checkbox`,
// `select`, or `none` for a null check). The app maps each kind to its own control: an input of
// that type, a switch, a select of the field's options (option groups included).
@Component({
    selector: "example-field-types",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER, AddRule, RuleRow, EmptyState],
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
        </div>
    `,
})
export default class FieldTypes {
    protected readonly styles = styles;
    protected readonly labels = COMBINATOR_LABELS;
    protected readonly model = createQueryBuilderModel(TYPED_QUERY, {
        fields: TYPED_FIELDS,
    });
}
