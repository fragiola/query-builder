import { Directive, input, type Signal } from "@angular/core";
import {
    bindGroupCombinator,
    type GroupCombinatorState,
} from "../inject/inject-group-combinator";

/**
 * A group's combinator as a button, on the app's `button`: a press switches the group to the next
 * configured combinator (`and` → `or` → `and`); its label is yours
 * (`#c="queryBuilderCombinator"`, `{{ c.state().combinator }}`). For a select or a segmented
 * control of your own, use `injectGroupCombinator`. Disabled with its group.
 */
@Directive({
    selector: "[queryBuilderCombinator]",
    exportAs: "queryBuilderCombinator",
    host: { type: "button", "(click)": "next()" },
})
export class QueryBuilderCombinator {
    /** the group (default: the enclosing `[queryBuilderGroup]`) */
    readonly queryBuilderCombinator = input<string | undefined>(undefined);
    private readonly control = bindGroupCombinator(
        () => this.queryBuilderCombinator(),
        true,
    );
    /** what the combinator shows */
    readonly state: Signal<GroupCombinatorState> = this.control.state;

    /** @internal switches to the next combinator */
    protected next(): void {
        const { combinators, combinator } = this.state();
        if (!combinators.length) return;
        this.control.set(
            combinators[
                (combinators.indexOf(combinator) + 1) % combinators.length
            ] as string,
        );
    }
}
