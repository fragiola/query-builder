import { ChangeDetectionStrategy, Component } from "@angular/core";
import {
    createQueryBuilderModel,
    QUERY_BUILDER,
} from "@fragiola/query-builder-angular";
import { FIELDS } from "../_kit/fields";
import { NESTED } from "../_kit/queries";
import { GroupBlock } from "./group-block";
import { SqlPanel } from "./sql-panel";
import * as styles from "./styles";

// The query as a SQL WHERE clause, written again on every commit. `formatSql` is parameterized by
// default: each value is a placeholder in the dialect's style (`?`, `$1`, `@p1`) and its value is
// in `params`, to hand to the driver; only the configured `fields` are written, and what it cannot
// write is in `skipped`, never thrown. `inline: true` writes escaped literals instead: an explicit
// opt-in, for display or a tool that takes no parameters.
@Component({
    selector: "example-export-sql",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER, GroupBlock, SqlPanel],
    template: `
        <div [queryBuilderRoot]="model" [class]="styles.root">
            <group-block />
            <sql-panel />
        </div>
    `,
})
export default class ExportSql {
    protected readonly styles = styles;
    protected readonly model = createQueryBuilderModel(NESTED, {
        fields: FIELDS,
    });
}
