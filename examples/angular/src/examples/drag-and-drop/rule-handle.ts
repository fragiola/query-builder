import { ChangeDetectionStrategy, Component, computed } from "@angular/core";
import {
    injectRuleField,
    QUERY_BUILDER,
} from "@fragiola/query-builder-angular";
import { LucideGripVertical } from "@lucide/angular";
import { FIELDS, fieldLabel } from "../_kit/fields";
import { HELP_ID } from "./help";
import * as styles from "./styles";

// A rule's handle, named after its field: "Move rule: Age".
@Component({
    selector: "rule-handle",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER, LucideGripVertical],
    template: `
        <button queryBuilderHandle [attr.aria-label]="label()" [attr.aria-describedby]="help"
            [class]="styles.handle">
            <svg lucideGripVertical aria-hidden="true"></svg>
        </button>
    `,
})
export class RuleHandle {
    protected readonly styles = styles;
    protected readonly help = HELP_ID;
    private readonly field = injectRuleField();
    protected readonly label = computed(
        () => `Move rule: ${fieldLabel(FIELDS, this.field.state().field)}`,
    );
}
