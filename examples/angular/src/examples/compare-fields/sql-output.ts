import {
    ChangeDetectionStrategy,
    Component,
    computed,
    effect,
    input,
    signal,
    untracked,
} from "@angular/core";
import type { Group, QueryBuilderModel } from "@fragiola/query-builder-angular";
import { formatSql } from "@fragiola/query-builder-angular/format/sql";
import { ORDER_FIELDS } from "./data";
import * as styles from "./styles";

// The query as a SQL condition (values inline), written again after every commit. It reads the
// root group, the same object until a commit changes it, into a signal: the query never enters
// Angular's reactivity itself.
@Component({
    selector: "sql-output",
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<pre data-testid="sql" [class]="styles.sql">{{ sql() }}</pre>`,
})
export class SqlOutput {
    readonly model = input.required<QueryBuilderModel>();
    protected readonly styles = styles;
    private readonly query = signal<Group | undefined>(undefined);
    protected readonly sql = computed(() => {
        const query = this.query();
        return query
            ? formatSql(query, { fields: ORDER_FIELDS, inline: true }).sql
            : "";
    });

    constructor() {
        effect((onCleanup) => {
            const model = this.model();
            untracked(() => {
                this.query.set(model.get("query"));
                onCleanup(
                    model.subscribe(() => this.query.set(model.get("query"))),
                );
            });
        });
    }
}
