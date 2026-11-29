import {
    ChangeDetectionStrategy,
    Component,
    computed,
    effect,
    signal,
} from "@angular/core";
import {
    injectQueryBuilder,
    type QueryNode,
} from "@fragiola/query-builder-angular";
import * as styles from "./styles";

let captions = 0;

// The document as JSON, written again on every commit. `get("query")` keeps its identity until a
// commit changes the query (a signal of it: the query never enters Angular's reactivity deeper
// than that), so this view (and the edited control) is all that renders again while typing; the
// document around it is `{ version: 1, query }`, what `get("query-json")` gives.
@Component({
    selector: "json-view",
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <section [attr.aria-labelledby]="caption" [class]="styles.panel">
            <span [id]="caption" [class]="styles.caption">Document</span>
            <!-- a scrolling block takes the keyboard -->
            <pre tabindex="0" data-testid="json" [class]="styles.code">{{ json() }}</pre>
        </section>
    `,
})
export class JsonView {
    protected readonly styles = styles;
    protected readonly caption = `json-caption-${++captions}`;
    private readonly qb = injectQueryBuilder();
    private readonly query = signal<QueryNode | undefined>(undefined);
    protected readonly json = computed(() =>
        JSON.stringify({ version: 1, query: this.query() }, null, 2),
    );

    constructor() {
        // the root's model (another one after a reset), read again after each of its commits
        effect((onCleanup) => {
            const model = this.qb.model();
            this.query.set(model.get("query"));
            onCleanup(
                model.subscribe(() => this.query.set(model.get("query"))),
            );
        });
    }
}
