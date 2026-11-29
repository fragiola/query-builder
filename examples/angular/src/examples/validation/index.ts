import { ChangeDetectionStrategy, Component } from "@angular/core";
import {
    createQueryBuilderModel,
    QUERY_BUILDER,
} from "@fragiola/query-builder-angular";
import { COMBINATOR_LABELS } from "../_kit/fields";
import { AddRule } from "./add-rule";
import { CHECKED_FIELDS, CHECKED_QUERY, validateQuery } from "./data";
import { EmptyState } from "./empty-state";
import { GroupReasons } from "./group-reasons";
import { QueryStatus } from "./query-status";
import { RuleRow } from "./rule-row";
import * as styles from "./styles";

// Validation is data, never a block (D4): the fields' validators and the query's `validator`
// return `{ valid, reasons }`, every edit goes through, and the model says what is wrong. An
// invalid rule carries `data-invalid` (its value control `aria-invalid`), its reasons are
// `get("validation-by", { nodeId })`, and `is("query-valid")` says whether the whole query is.
@Component({
    selector: "example-validation",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        QUERY_BUILDER,
        AddRule,
        GroupReasons,
        QueryStatus,
        RuleRow,
        EmptyState,
    ],
    template: `
        <div [queryBuilderRoot]="model" [class]="styles.root">
            <div queryBuilderGroup aria-label="Query" [class]="styles.group">
                <div [class]="styles.header">
                    <button queryBuilderCombinator #c="queryBuilderCombinator" [class]="styles.combinator">{{ labels[c.state().combinator] }}</button>
                    <add-rule />
                    <span [class]="styles.spacer"></span>
                    <query-status [model]="model" />
                </div>
                <group-reasons />
                <div queryBuilderRules [class]="styles.rules">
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
export default class Validation {
    protected readonly styles = styles;
    protected readonly labels = COMBINATOR_LABELS;
    protected readonly model = createQueryBuilderModel(CHECKED_QUERY, {
        fields: CHECKED_FIELDS,
        validator: validateQuery,
    });
}
