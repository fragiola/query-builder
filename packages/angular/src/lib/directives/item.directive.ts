import { Directive, inject, input } from "@angular/core";
import {
    bindPart,
    injectHost,
    QUERY_BUILDER_ITEM,
    QUERY_BUILDER_NODE,
} from "@fragiola/query-builder-angular/internal";
import type { QueryBuilderChild } from "./child.directive";

const none = () => ({});

/**
 * A child's item element (`role="listitem"`, D8): `[queryBuilderItem]="child"` on the element of
 * a `*queryBuilderChild` template. The parts inside it (a `[queryBuilderRule]`, the app's own rule
 * element's injection functions) read their node from here.
 */
@Directive({
    selector: "[queryBuilderItem]",
    providers: [
        {
            provide: QUERY_BUILDER_NODE,
            useFactory: () => inject(QueryBuilderItem).nodeId,
        },
        // a `[queryBuilderRule]` (or group) on the item's own element is for its child
        {
            provide: QUERY_BUILDER_ITEM,
            useFactory: () => inject(QueryBuilderItem).nodeId,
        },
    ],
})
export class QueryBuilderItem {
    /** the child, as `*queryBuilderChild` gives it */
    readonly queryBuilderItem = input.required<QueryBuilderChild>();
    /** @internal the node the parts inside belong to */
    readonly nodeId = (): string => this.queryBuilderItem().id;

    constructor() {
        bindPart(
            "item",
            () => this.queryBuilderItem().id,
            none,
            undefined,
            injectHost(),
            "item",
        );
    }
}
