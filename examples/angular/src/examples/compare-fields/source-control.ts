import { ChangeDetectionStrategy, Component } from "@angular/core";
import {
    injectRuleValueSource,
    QUERY_BUILDER,
    type ValueSource,
} from "@fragiola/query-builder-angular";
import { SEGMENTED_CONTROL } from "#/components/ui/segmented-control";

/** The value sources' labels: the names are the package's, the words are the app's. */
const SOURCE_LABELS: Readonly<Record<ValueSource, string>> = {
    value: "Value",
    field: "Field",
};

// Where the value comes from, shown only for a field that allows more than one source.
@Component({
    selector: "source-control",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER, SEGMENTED_CONTROL],
    template: `
        @let state = source.state();
        @if (state.valueSources.length >= 2) {
            <div kitSegmentedControl queryBuilderValueSource aria-label="Compare with" [value]="state.valueSource"
                (valueChange)="$event && source.set($any($event))">
                @for (each of state.valueSources; track each) {
                    <button kitSegmentedControlItem [value]="each">
                        <span kitSegmentedControlItemText>{{ labels[each] }}</span>
                    </button>
                }
            </div>
        }
    `,
})
export class SourceControl {
    protected readonly labels = SOURCE_LABELS;
    protected readonly source = injectRuleValueSource();
}
