import { ChangeDetectionStrategy, Component } from "@angular/core";
import { injectRuleValue } from "@fragiola/query-builder-angular";
import { ValueBounds } from "./value-bounds";
import { ValueChoices } from "./value-choices";
import { ValueSingle } from "./value-single";
import { ValueWords } from "./value-words";

// The control the value's arity and editor call for.
@Component({
    selector: "value-editor",
    changeDetection: ChangeDetectionStrategy.OnPush,
    // its inputs are the rule row's own flex items, as React's fragment
    host: { class: "contents" },
    imports: [ValueBounds, ValueChoices, ValueSingle, ValueWords],
    template: `
        @let state = control.state();
        @if (state.arity === 0) {
        } @else if (state.arity === 2) {
            <value-bounds [control]="control" />
        } @else if (state.arity === "n" && state.editor === "multiselect") {
            <value-choices [control]="control" />
        } @else if (state.arity === "n") {
            <value-words [control]="control" />
        } @else {
            <value-single [control]="control" />
        }
    `,
})
export class ValueEditor {
    protected readonly control = injectRuleValue();
}
