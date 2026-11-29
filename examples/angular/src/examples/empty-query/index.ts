import { ChangeDetectionStrategy, Component } from "@angular/core";
import {
    createQueryBuilderModel,
    QUERY_BUILDER,
} from "@fragiola/query-builder-angular";
import { FIELDS } from "../_kit/fields";
import { FormatsPanel } from "./formats-panel";
import { GroupBlock } from "./group-block";
import * as styles from "./styles";

/** A document with no rules yet: the builder shows its empty state. */
const EMPTY = {
    version: 1,
    query: { type: "group", combinator: "and", rules: [] },
} as const;

// A query that starts with no rules. `*queryBuilderEmpty` renders the app's empty state (a message
// and the add actions) only while a group has no children: at the root here, and in a new group.
// An empty group is no condition, so every format writes its match-all for an empty query (SQL
// `1 = 1`, MongoDB `{}`, JsonLogic and CEL `true`), and an unfinished group never empties the
// result: an empty `or` inside an `and` is left out.
@Component({
    selector: "example-empty-query",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER, GroupBlock, FormatsPanel],
    template: `
        <div [queryBuilderRoot]="model" [class]="styles.root">
            <group-block />
            <formats-panel />
        </div>
    `,
})
export default class EmptyQuery {
    protected readonly styles = styles;
    protected readonly model = createQueryBuilderModel(EMPTY, {
        fields: FIELDS,
    });
}
