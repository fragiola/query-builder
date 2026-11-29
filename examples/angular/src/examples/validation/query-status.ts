import {
    ChangeDetectionStrategy,
    Component,
    effect,
    input,
    signal,
} from "@angular/core";
import type { QueryBuilderModel } from "@fragiola/query-builder-angular";
import { LucideCircleAlert, LucideCircleCheck } from "@lucide/angular";
import { Badge } from "#/components/atoms/badge";
import * as styles from "./styles";

// Whether the whole query is valid, and how many nodes are not: read again after every commit.
@Component({
    selector: "query-status",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Badge, LucideCircleAlert, LucideCircleCheck],
    template: `
        @let current = status();
        <output data-testid="status">
            <span kitBadge [class]="styles.status(current.valid)">
                @if (current.valid) {
                    <svg lucideCircleCheck aria-hidden="true"></svg>
                    Valid query
                } @else {
                    <svg lucideCircleAlert aria-hidden="true"></svg>
                    Invalid query: {{ current.problems }} {{ current.problems === 1 ? "problem" : "problems" }}
                }
            </span>
        </output>
    `,
})
export class QueryStatus {
    readonly model = input.required<QueryBuilderModel>();
    protected readonly styles = styles;
    protected readonly status = signal({ valid: true, problems: 0 });

    constructor() {
        effect((onCleanup) => {
            const model = this.model();
            const read = () =>
                this.status.set({
                    valid: model.is("query-valid"),
                    problems: Object.values(model.get("validation")).filter(
                        (each) => !each.valid,
                    ).length,
                });
            read();
            onCleanup(model.subscribe(read));
        });
    }
}
