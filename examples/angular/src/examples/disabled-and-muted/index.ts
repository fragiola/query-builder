import { ChangeDetectionStrategy, Component } from "@angular/core";
import {
    createQueryBuilderModel,
    QUERY_BUILDER,
} from "@fragiola/query-builder-angular";
import { FIELDS } from "../_kit/fields";
import { NESTED } from "../_kit/queries";
import { GroupBlock } from "./group-block";
import { SqlPreview } from "./sql-preview";
import * as styles from "./styles";

// Two flags on any node, each a command: `node.set-disabled` locks a rule or a group (the model
// refuses every edit under a locked node, and its controls get `state().disabled`),
// `node.set-muted` mutes it (it stays in the query, the formatters leave it out). The parts mark
// both (`data-disabled`, `data-muted`), for the styles; the SQL beside the query is `formatSql` of
// the document, again after every commit.
@Component({
    selector: "example-disabled-and-muted",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER, GroupBlock, SqlPreview],
    template: `
        <div [queryBuilderRoot]="model" [class]="styles.root">
            <group-block />
            <sql-preview [model]="model" />
        </div>
    `,
})
export default class DisabledAndMuted {
    protected readonly styles = styles;
    protected readonly model = createQueryBuilderModel(NESTED, {
        fields: FIELDS,
    });
}
