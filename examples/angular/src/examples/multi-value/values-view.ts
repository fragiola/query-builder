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
import * as styles from "./styles";

// Each rule's value as the document holds it, read again after every commit (a signal of the
// query: frozen data, never made reactive itself).
@Component({
    selector: "values-view",
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<pre data-testid="values" [class]="styles.values">{{ text() }}</pre>`,
})
export class ValuesView {
    readonly model = input.required<QueryBuilderModel>();
    protected readonly styles = styles;
    private readonly query = signal<Group | undefined>(undefined);
    protected readonly text = computed(() =>
        (this.query()?.rules ?? [])
            .map((node) =>
                node.type === "rule"
                    ? `${node.field} ${node.operator} ${JSON.stringify(node.value)}`
                    : "",
            )
            .join("\n"),
    );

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
