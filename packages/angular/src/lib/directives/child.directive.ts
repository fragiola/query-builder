import {
    Directive,
    type EmbeddedViewRef,
    effect,
    inject,
    TemplateRef,
    untracked,
    ViewContainerRef,
} from "@angular/core";
import type { QueryNode } from "@fragiola/query-builder";
import { QueryBuilderRules } from "./rules.directive";

/** A child of a group, as `*queryBuilderChild` gives it: the same object while it is the same node. */
export interface QueryBuilderChild {
    readonly id: string;
    readonly type: QueryNode["type"];
}

/** The context of a `*queryBuilderChild` template: `let child` (or `let-child`). */
export interface QueryBuilderChildContext {
    readonly $implicit: QueryBuilderChild;
    readonly child: QueryBuilderChild;
}

/**
 * The children function (React's `Rules` children): a template inside a `[queryBuilderRules]`,
 * rendered for each child of its group, in order, keyed by its id. The template is the child's
 * item element (`[queryBuilderItem]="child"`) with the app's rule or group inside:
 *
 * ```html
 * <div *queryBuilderChild="let child" [queryBuilderItem]="child">
 *     @if (child.type === "group") { <app-group [nodeId]="child.id" /> }
 *     @else { <app-rule [nodeId]="child.id" /> }
 * </div>
 * ```
 *
 * A child's view is created once, when the child appears, and never refreshed by another child's
 * change: its context never changes. A move keeps a child's view when it stays in its group.
 */
@Directive({ selector: "ng-template[queryBuilderChild]" })
export class QueryBuilderChildTemplate {
    constructor() {
        const rules = inject(QueryBuilderRules);
        const template =
            inject<TemplateRef<QueryBuilderChildContext>>(TemplateRef);
        const container = inject(ViewContainerRef);
        const views = new Map<
            string,
            EmbeddedViewRef<QueryBuilderChildContext>
        >();
        effect(() => {
            const ids = rules.ids();
            untracked(() => {
                const { model, store } = rules.context.instance();
                const document = (container.element.nativeElement as Node)
                    .ownerDocument;
                const active = document?.activeElement;
                // a child is its id and its type (another model may reuse an id for another type)
                const keep = new Map(
                    ids.map((id) => [
                        id,
                        model.get("node-by", { id })?.type ?? "rule",
                    ]),
                );
                for (const [id, view] of views) {
                    if (keep.get(id) === view.context.child.type) continue;
                    // a node moved with the focus in it (a keyboard drop) takes it back where
                    // it lands: its handle mounts again in this flush
                    const handle = active?.closest(
                        '[data-query-builder-part="handle"]',
                    );
                    if (
                        handle &&
                        view.rootNodes.some((node: Node) =>
                            node.contains(handle),
                        )
                    ) {
                        const lost = handle.getAttribute("data-node-id") ?? "";
                        store.lost = lost;
                        queueMicrotask(() => {
                            if (store.lost === lost) store.lost = undefined;
                        });
                    }
                    view.destroy();
                    views.delete(id);
                }
                ids.forEach((id, index) => {
                    let view = views.get(id);
                    if (!view) {
                        const child: QueryBuilderChild = {
                            id,
                            type: keep.get(id) ?? "rule",
                        };
                        view = container.createEmbeddedView(
                            template,
                            { $implicit: child, child },
                            { index },
                        );
                        views.set(id, view);
                    } else if (container.get(index) !== view) {
                        container.move(view, index);
                    }
                });
                // a view moved in its group (a node moved up among its siblings) is taken out
                // and put back, which blurs what had the focus in it: it takes it back
                if (active?.isConnected && document?.activeElement !== active) {
                    (active as HTMLElement).focus({ preventScroll: true });
                }
            });
        });
    }

    static ngTemplateContextGuard(
        _directive: QueryBuilderChildTemplate,
        _context: unknown,
    ): _context is QueryBuilderChildContext {
        return true;
    }
}
