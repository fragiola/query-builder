import { Directive, inject, input, type Signal } from "@angular/core";
import { QUERY_BUILDER_NODE } from "@fragiola/query-builder-angular/internal";
import { bindRule, type RuleState } from "../inject/inject-rule";

/**
 * A rule, on the app's element: `<div queryBuilderRule>` inside an item (or
 * `[queryBuilderRule]="child.id"`). Its state is in `data-*` (`data-disabled`, `data-muted`,
 * `data-invalid`; `#rule="queryBuilderRule"`'s `state()`) and its place in
 * `data-query-builder-path`. It renders no control: the field, operator, value and value source
 * are the app's elements with their directives (D10), which read the rule from here.
 */
@Directive({
    selector: "[queryBuilderRule]",
    exportAs: "queryBuilderRule",
    providers: [
        {
            provide: QUERY_BUILDER_NODE,
            useFactory: () => inject(QueryBuilderRule).nodeId,
        },
    ],
})
export class QueryBuilderRule {
    /** the rule (`child.id`; default: the enclosing item's) */
    readonly queryBuilderRule = input<string | undefined>(undefined);
    private readonly rule = bindRule(() => this.queryBuilderRule(), true);
    /** @internal the node the parts inside belong to */
    readonly nodeId: () => string = this.rule.nodeId;
    /** what the rule shows */
    readonly state: Signal<RuleState> = this.rule.state;
}
