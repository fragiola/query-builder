import {
    ChangeDetectionStrategy,
    Component,
    computed,
    effect,
    signal,
    untracked,
} from "@angular/core";
import { injectQueryBuilder } from "@fragiola/query-builder-angular";
import { formatCel } from "@fragiola/query-builder-angular/format/cel";
import { formatJsonLogic } from "@fragiola/query-builder-angular/format/jsonlogic";
import { formatMongoDb } from "@fragiola/query-builder-angular/format/mongodb";
import { formatSql } from "@fragiola/query-builder-angular/format/sql";
import { FIELDS } from "../_kit/fields";
import { Output } from "./output";
import * as styles from "./styles";

// The four outputs of the current query, side by side. It subscribes to the model itself:
// `get("query")` keeps its identity until a commit changes the query, so only this panel (and
// the edited control) renders again while typing. A commit moves a signal; the query itself never
// enters Angular's reactivity.
@Component({
    selector: "formats-panel",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Output],
    template: `
        <div [class]="styles.panel">
            @for (output of outputs(); track output.id) {
                <format-output [id]="output.id" [label]="output.label" [text]="output.text"
                    [skipped]="output.skipped" />
            }
        </div>
    `,
})
export class FormatsPanel {
    protected readonly styles = styles;
    private readonly qb = injectQueryBuilder();
    /** moves on every commit of the model (read in `outputs`) */
    private readonly commits = signal(0);
    protected readonly outputs = computed(() => {
        this.commits();
        const query = this.qb.model().get("query");
        const options = { fields: FIELDS };
        const sql = formatSql(query, options);
        const mongo = formatMongoDb(query, options);
        const logic = formatJsonLogic(query, options);
        const cel = formatCel(query, options);
        return [
            {
                id: "sql",
                label: "SQL",
                text: sql.sql,
                skipped: sql.skipped.length,
            },
            {
                id: "mongodb",
                label: "MongoDB",
                text: JSON.stringify(mongo.query, null, 2),
                skipped: mongo.skipped.length,
            },
            {
                id: "jsonlogic",
                label: "JsonLogic",
                text: JSON.stringify(logic.logic, null, 2),
                skipped: logic.skipped.length,
            },
            {
                id: "cel",
                label: "CEL",
                text: cel.cel,
                skipped: cel.skipped.length,
            },
        ];
    });

    constructor() {
        // the root's model (another one, a new subscription): read once the root has it
        effect((onCleanup) => {
            const model = this.qb.model();
            untracked(() =>
                onCleanup(
                    model.subscribe(() => this.commits.update((n) => n + 1)),
                ),
            );
        });
    }
}
