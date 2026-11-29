import { ChangeDetectionStrategy, Component, computed } from "@angular/core";
import {
    injectGroup,
    injectQueryBuilder,
} from "@fragiola/query-builder-angular";
import { reasonLabel } from "./data";
import * as styles from "./styles";

// The root group's reasons (the query validator's: an empty group), shown while it is invalid.
@Component({
    selector: "group-reasons",
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <ul data-testid="group-reasons" [class]="styles.reasons">
            @for (reason of reasons(); track reason) {
                <li>{{ label(reason) }}</li>
            }
        </ul>
    `,
})
export class GroupReasons {
    protected readonly styles = styles;
    protected readonly label = reasonLabel;
    private readonly qb = injectQueryBuilder();
    private readonly group = injectGroup();
    protected readonly reasons = computed(() => {
        const { invalid, nodeId } = this.group.state();
        return invalid
            ? (this.qb.model().get("validation-by", { nodeId })?.reasons ?? [])
            : [];
    });
}
