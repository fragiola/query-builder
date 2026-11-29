import { Directive, input, type Signal } from "@angular/core";
import {
    bindAttributes,
    bindControl,
    injectHost,
} from "@fragiola/query-builder-angular/internal";

/** What a group's negation toggle shows. */
export interface NotState {
    /** the group is negated */
    readonly not: boolean;
    readonly disabled: boolean;
}

/**
 * A group's negation as a toggle button, on the app's `button` (`aria-pressed`): a press runs
 * `group.set-not`; its label ("Not") is yours. Disabled with its group.
 */
@Directive({
    selector: "[queryBuilderNot]",
    exportAs: "queryBuilderNot",
    host: {
        type: "button",
        "(click)": "toggle()",
    },
})
export class QueryBuilderNot {
    /** the group (default: the enclosing `[queryBuilderGroup]`) */
    readonly queryBuilderNot = input<string | undefined>(undefined);
    private readonly host = injectHost();
    private readonly control = bindControl<NotState, boolean>(
        "not",
        () => this.queryBuilderNot(),
        (model, id) => {
            const group = model.get("node-by", { id });
            return {
                not: group?.type === "group" && !!group.not,
                disabled: model.is("node-disabled", { nodeId: id }),
            };
        },
        "group.set-not",
        "groupId",
        "not",
        this.host,
    );
    /** what the toggle shows */
    readonly state: Signal<NotState> = this.control.state;

    constructor() {
        bindAttributes(this.host, () => ({
            "aria-pressed": String(this.state().not),
        }));
    }

    /** @internal toggles the negation */
    protected toggle(): void {
        this.control.set(!this.state().not);
    }
}
