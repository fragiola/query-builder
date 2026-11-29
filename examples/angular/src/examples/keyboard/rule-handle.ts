import { ChangeDetectionStrategy, Component, computed } from "@angular/core";
import {
    injectRuleField,
    QUERY_BUILDER,
} from "@fragiola/query-builder-angular";
import { LucideCircleDot } from "@lucide/angular";
import { FIELDS, fieldLabel } from "../_kit/fields";
import { HELP_ID } from "./help";
import * as styles from "./styles";

// A rule's handle, named after its field: "Rule: Age".
@Component({
    selector: "rule-handle",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER, LucideCircleDot],
    template: `
        <button queryBuilderHandle [attr.aria-label]="label()" [attr.aria-describedby]="help"
            [class]="styles.handle">
            <svg lucideCircleDot aria-hidden="true"></svg>
        </button>
    `,
})
export class RuleHandle {
    protected readonly styles = styles;
    protected readonly help = HELP_ID;
    private readonly field = injectRuleField();
    protected readonly label = computed(
        () => `Rule: ${fieldLabel(FIELDS, this.field.state().field)}`,
    );
}
