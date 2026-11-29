import {
    ChangeDetectionStrategy,
    Component,
    computed,
    effect,
    input,
    signal,
} from "@angular/core";
import type {
    QueryBuilderModel,
    QueryNode,
} from "@fragiola/query-builder-angular";
import { formatSql } from "@fragiola/query-builder-angular/format/sql";
import { FIELDS } from "../_kit/fields";
import * as styles from "./styles";

// The query as SQL: the model's document after each commit, muted nodes left out.
@Component({
    selector: "sql-preview",
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <section aria-label="SQL" [class]="styles.preview">
            <h2 [class]="styles.previewTitle">WHERE</h2>
            <pre data-testid="sql" [class]="styles.sql">{{ formatted().sql }}</pre>
            <p [class]="styles.params">Parameters: {{ params() }}</p>
        </section>
    `,
})
export class SqlPreview {
    readonly model = input.required<QueryBuilderModel>();
    protected readonly styles = styles;
    // the root group keeps its identity until a commit changes the query
    private readonly query = signal<QueryNode | undefined>(undefined);
    protected readonly formatted = computed(() => {
        // a new root is a new document
        this.query();
        return formatSql(this.model().get("query-json"), { fields: FIELDS });
    });
    protected readonly params = computed(() =>
        this.formatted()
            .params.map((param) => JSON.stringify(param))
            .join(", "),
    );

    constructor() {
        effect((onCleanup) => {
            const model = this.model();
            this.query.set(model.get("query"));
            onCleanup(
                model.subscribe(() => this.query.set(model.get("query"))),
            );
        });
    }
}
