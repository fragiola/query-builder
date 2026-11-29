import { ChangeDetectionStrategy, Component } from "@angular/core";
import {
    createQueryBuilderModel,
    QUERY_BUILDER,
} from "@fragiola/query-builder-angular";
import { FIELDS } from "../_kit/fields";
import { NESTED } from "../_kit/queries";
import { GroupBlock } from "./group-block";
import * as styles from "./styles";

// Groups inside groups. The recursion is yours: a group renders its `queryBuilderRules`, whose
// `*queryBuilderChild` template renders a rule or, for a child group, the same `GroupBlock` again.
// Each group has its combinator (`queryBuilderCombinator`, a button that switches AND and OR) and
// its NOT (`queryBuilderNot`, a toggle); the branch lines are the item elements' styles.
@Component({
    selector: "example-nested-groups",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER, GroupBlock],
    template: `
        <div [queryBuilderRoot]="model" [class]="styles.root">
            <group-block />
        </div>
    `,
})
export default class NestedGroups {
    protected readonly styles = styles;
    protected readonly model = createQueryBuilderModel(NESTED, {
        fields: FIELDS,
    });
}
