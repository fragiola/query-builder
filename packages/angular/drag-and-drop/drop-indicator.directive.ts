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
import type {
    DragState,
    DropPosition,
} from "@fragiola/query-builder/drag-and-drop";
import { bindPart } from "@fragiola/query-builder-angular/internal";

/** What a drop indicator shows. */
export interface DropIndicatorState {
    /** where the drop lands, relative to the node: `before`, `after` or `inside` */
    readonly position: DropPosition;
    /** the drop copies (the copy modifier is held) */
    readonly copy: boolean;
}

/** The context of a `*queryBuilderDropIndicator` template: `let drop`. */
export interface DropIndicatorContext {
    readonly $implicit: DropIndicatorState;
}

/**
 * Where a drag would drop, beside or inside its node: `<div *queryBuilderDropIndicator></div>`
 * inside each rule and group (after its content, or placed by your styles). Its element is there
 * only while a drag's target is its node, with `data-position` (`before`, `after`, `inside`) and
 * `data-copy` for your styles, `aria-hidden`. It reads no layout: the engine measured every node
 * when the drag started (H6). Needs `dragAndDrop()` on the root.
 */
@Directive({ selector: "ng-template[queryBuilderDropIndicator]" })
export class DropIndicator {
    /** the node (default: the enclosing `[queryBuilderGroup]` or `[queryBuilderRule]`) */
    readonly queryBuilderDropIndicator = input<string | undefined>(undefined);

    constructor() {
        const template = inject<TemplateRef<DropIndicatorContext>>(TemplateRef);
        const container = inject(ViewContainerRef);
        const { snapshot } = bindPart(
            "drop-indicator",
            () => this.queryBuilderDropIndicator(),
            ({ engine }, nodeId) => {
                const state = (engine.get as (key: string) => DragState | null)(
                    "drag",
                );
                return state?.targetId === nodeId
                    ? { position: state.position, copy: state.copy }
                    : { position: null, copy: false };
            },
            undefined,
            null,
        );
        // another place or modifier is another element: a drag changes them a few times per node
        let view: EmbeddedViewRef<DropIndicatorContext> | undefined;
        effect(() => {
            const [attributes, drop] = snapshot();
            untracked(() => {
                view?.destroy();
                view = undefined;
                if (!drop.position) return;
                view = container.createEmbeddedView(template, {
                    $implicit: drop as DropIndicatorState,
                });
                const values = {
                    ...attributes,
                    "aria-hidden": "true",
                    "data-position": drop.position,
                    ...(drop.copy && { "data-copy": "" }),
                };
                // its element: the template's first
                const element = (view.rootNodes as Node[]).find(
                    (node) => node.nodeType === 1,
                ) as Element | undefined;
                for (const [name, value] of Object.entries(values)) {
                    element?.setAttribute(name, String(value));
                }
            });
        });
    }

    static ngTemplateContextGuard(
        _directive: DropIndicator,
        _context: unknown,
    ): _context is DropIndicatorContext {
        return true;
    }
}
