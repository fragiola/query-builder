import { ChangeDetectionStrategy, Component, computed } from "@angular/core";
import { injectRuleField } from "@fragiola/query-builder-angular";
import { Badge } from "#/components/atoms/badge";
import { DATATYPE_LABELS, TYPED_FIELDS } from "./data";

// The rule's field's datatype, from the app's own config: it renders again when the field changes.
@Component({
    selector: "datatype-badge",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Badge],
    template: `<span kitBadge variant="outline" data-testid="datatype">{{ label() }}</span>`,
})
export class DatatypeBadge {
    private readonly field = injectRuleField();
    protected readonly label = computed(
        () =>
            DATATYPE_LABELS[
                TYPED_FIELDS.find(
                    (field) => field.name === this.field.state().field,
                )?.datatype ?? "text"
            ],
    );
}
