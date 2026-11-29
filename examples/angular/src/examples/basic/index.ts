import { ChangeDetectionStrategy, Component } from "@angular/core";
import {
    createQueryBuilderModel,
    QUERY_BUILDER,
} from "@fragiola/query-builder-angular";
import { COMBINATOR_LABELS } from "../_kit/fields";
import { SIMPLE } from "../_kit/queries";
import { AddRule } from "./add-rule";
import { EmptyState } from "./empty-state";
import { BASIC_FIELDS } from "./fields";
import { RuleRow } from "./rule-row";
import * as styles from "./styles";

// A query you assemble yourself: the root group, its combinator, its rules. The package renders
// no control: each select and input is the kit's, wired by a control directive
// (`queryBuilderField`, `queryBuilderOperator`, `queryBuilderValue` give `state()` and `set()`).
// Typing in a value renders that value's input only.
@Component({
    selector: "example-basic",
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
                    <!-- one view per child, created once: an edit renders no other child -->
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
export default class Basic {
    protected readonly styles = styles;
    protected readonly labels = COMBINATOR_LABELS;
    protected readonly model = createQueryBuilderModel(SIMPLE, {
        fields: BASIC_FIELDS,
    });
}
