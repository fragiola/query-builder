import {
    ChangeDetectionStrategy,
    Component,
    computed,
    effect,
    signal,
    untracked,
} from "@angular/core";
import { injectQueryBuilder } from "@fragiola/query-builder-angular";
import {
    formatSql,
    type SqlDialect,
} from "@fragiola/query-builder-angular/format/sql";
import { SELECT } from "#/components/ui/select";
import { SWITCH } from "#/components/ui/switch";
import { FIELDS } from "../_kit/fields";
import * as styles from "./styles";

const DIALECTS: readonly { value: SqlDialect; label: string }[] = [
    { value: "ansi", label: "ANSI SQL" },
    { value: "postgres", label: "PostgreSQL" },
    { value: "mysql", label: "MySQL" },
    { value: "sqlite", label: "SQLite" },
    { value: "mssql", label: "SQL Server" },
];

let panels = 0;

// The SQL of the current query. It subscribes to the model itself: `get("query")` keeps its
// identity until a commit changes the query, so this panel (and the edited control) is all that
// renders again while typing. A commit moves a signal; the query itself never enters Angular's
// reactivity.
@Component({
    selector: "sql-panel",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [SELECT, SWITCH],
    template: `
        <div [class]="styles.panel">
            <div [class]="styles.toolbar">
                <ng-container kitSelect [items]="dialects" [value]="dialect()" (valueChange)="pick($event)">
                    <button kitSelectTrigger aria-label="Dialect" [class]="styles.select">
                        <span kitSelectValue></span>
                    </button>
                    <kit-select-content>
                        @for (each of dialects; track each.value) {
                            <div kitSelectItem [value]="each.value">{{ each.label }}</div>
                        }
                    </kit-select-content>
                </ng-container>
                <span [class]="styles.choice">
                    <button kitSwitch [attr.aria-labelledby]="ids.inline" [(checked)]="inline">
                        <span kitSwitchThumb></span>
                    </button>
                    <span [id]="ids.inline">Inline values</span>
                </span>
            </div>
            <section [attr.aria-labelledby]="ids.sql" [class]="styles.output">
                <span [id]="ids.sql" [class]="styles.caption">SQL</span>
                <!-- a scrolling block takes the keyboard -->
                <pre tabindex="0" data-testid="sql" [class]="styles.code">{{ result().sql || "(no condition: every row)" }}</pre>
            </section>
            <section [attr.aria-labelledby]="ids.params" [class]="styles.output">
                <span [id]="ids.params" [class]="styles.caption">Parameters</span>
                <pre tabindex="0" data-testid="params" [class]="styles.code">{{ params() }}</pre>
            </section>
            @if (result().skipped.length > 0) {
                <p data-testid="skipped" [class]="styles.note">Left out: {{ reasons() }}</p>
            }
        </div>
    `,
})
export class SqlPanel {
    protected readonly styles = styles;
    protected readonly dialects = DIALECTS;
    private readonly qb = injectQueryBuilder();
    /** moves on every commit of the model (read in `query`) */
    private readonly commits = signal(0);
    private readonly query = computed(() => {
        this.commits();
        return this.qb.model().get("query");
    });
    protected readonly dialect = signal<SqlDialect>("postgres");
    protected readonly inline = signal(false);
    protected readonly result = computed(() =>
        formatSql(this.query(), {
            fields: FIELDS,
            dialect: this.dialect(),
            inline: this.inline(),
        }),
    );
    protected readonly params = computed(() =>
        JSON.stringify(this.result().params),
    );
    protected readonly reasons = computed(() =>
        this.result()
            .skipped.map((each) => each.reason)
            .join(", "),
    );
    protected readonly ids = (() => {
        const n = ++panels;
        return {
            sql: `export-sql-${n}-sql`,
            params: `export-sql-${n}-params`,
            inline: `export-sql-${n}-inline`,
        };
    })();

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

    protected pick(value: string | null) {
        const picked = DIALECTS.find((each) => each.value === value);
        if (picked) this.dialect.set(picked.value);
    }
}
