import {
    Directive,
    type EmbeddedViewRef,
    effect,
    inject,
    input,
    TemplateRef,
    untracked,
    ViewContainerRef,
} from "@angular/core";
import { bindPart } from "@fragiola/query-builder-angular/internal";

/** What a group's empty state shows. */
export interface EmptyState {
    /** the group */
    readonly nodeId: string;
}

/** The context of a `*queryBuilderEmpty` template: `let empty`. */
export interface EmptyContext {
    readonly $implicit: EmptyState;
}

/**
 * A group's empty state (Epic #26), structural like `*queryBuilderDropIndicator`:
 * `<div *queryBuilderEmpty>…</div>` beside the group's `[queryBuilderRules]` (never inside it, so
 * the list holds only its items). Its element exists only while the group has no children (the
 * root, for a query with no rules), with the part's attributes; what it holds (a message, "Add
 * rule") is the app's: it has no text or role of its own. Its node is the enclosing
 * `[queryBuilderGroup]`, else the root group, or the id given (`*queryBuilderEmpty="'g1'"`). It
 * reads only whether the group is empty: adding or removing a second child, or editing a rule,
 * renders it no more, and its view lives while the group stays empty.
 */
@Directive({ selector: "ng-template[queryBuilderEmpty]" })
export class QueryBuilderEmpty {
    /** the group (default: the enclosing `[queryBuilderGroup]`, else the root group) */
    readonly queryBuilderEmpty = input<string | undefined>(undefined);

    constructor() {
        const template = inject<TemplateRef<EmptyContext>>(TemplateRef);
        const container = inject(ViewContainerRef);
        const { snapshot, nodeId } = bindPart(
            "empty",
            () => this.queryBuilderEmpty(),
            ({ model }, id) => ({
                // a group with no children (a rule's id shows nothing)
                empty:
                    model.get("node-by", { id })?.type === "group" &&
                    model.get("group-children-ids-by", { groupId: id })
                        .length === 0,
            }),
            undefined,
            null,
        );
        let view: EmbeddedViewRef<EmptyContext> | undefined;
        let element: Element | undefined;
        let applied: Readonly<Record<string, string | number>> = {};
        // the view comes and goes with the emptiness only (the snapshot's halves are kept while
        // nothing in them differs); its attributes are kept on its element while it is there
        effect(() => {
            const [attributes, { empty }] = snapshot();
            untracked(() => {
                if (empty && !view) {
                    view = container.createEmbeddedView(template, {
                        $implicit: { nodeId: nodeId() },
                    });
                    // its element: the template's first
                    element = (view.rootNodes as Node[]).find(
                        (node) => node.nodeType === 1,
                    ) as Element | undefined;
                    applied = {};
                } else if (!empty && view) {
                    view.destroy();
                    view = element = undefined;
                }
                if (!element) return;
                for (const name in applied) {
                    if (attributes[name] === undefined)
                        element.removeAttribute(name);
                }
                for (const [name, value] of Object.entries(attributes)) {
                    if (value !== undefined && value !== applied[name])
                        element.setAttribute(name, String(value));
                }
                applied = attributes as Record<string, string | number>;
            });
        });
    }

    static ngTemplateContextGuard(
        _directive: QueryBuilderEmpty,
        _context: unknown,
    ): _context is EmptyContext {
        return true;
    }
}
