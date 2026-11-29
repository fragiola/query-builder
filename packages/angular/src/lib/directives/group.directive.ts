import { Directive, inject, input, type Signal } from "@angular/core";
import { QUERY_BUILDER_NODE } from "@fragiola/query-builder-angular/internal";
import { bindGroup, type GroupState } from "../inject/inject-group";

/**
 * A group (`role="group"`, D8), on the app's element: `<fieldset queryBuilderGroup>` (the root
 * group) or `<div [queryBuilderGroup]="child.id">`. Its accessible name is the app's
 * (`aria-label`, or `aria-labelledby` its header), its state in `data-*` (`data-not`,
 * `data-disabled`, `data-muted`, `data-invalid`, `#group="queryBuilderGroup"`'s `state()`) and its
 * place in `data-query-builder-path`. The parts inside it are its own. An edit inside it never
 * renders it again.
 */
@Directive({
    selector: "[queryBuilderGroup]",
    exportAs: "queryBuilderGroup",
    providers: [
        {
            provide: QUERY_BUILDER_NODE,
            useFactory: () => inject(QueryBuilderGroup).nodeId,
        },
    ],
})
export class QueryBuilderGroup {
    /** the group (default: the enclosing node, else the root group: give it inside a `queryBuilderChild`) */
    readonly queryBuilderGroup = input<string | undefined>(undefined);
    private readonly group = bindGroup(() => this.queryBuilderGroup(), true);
    /** @internal the node the parts inside belong to */
    readonly nodeId: () => string = this.group.nodeId;
    /** what the group shows */
    readonly state: Signal<GroupState> = this.group.state;
}
