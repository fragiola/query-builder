import {
    afterRenderEffect,
    computed,
    Directive,
    input,
    type Signal,
    untracked,
} from "@angular/core";
import { bindPart, has } from "@fragiola/query-builder-angular/internal";

/** What a node's handle shows. */
export interface HandleState {
    readonly nodeId: string;
    /** it is the structure's tab stop (`tabindex="0"`, the roving focus, D8) */
    readonly tabStop: boolean;
    readonly disabled: boolean;
    /** its node is being dragged (with `dragAndDrop()`) */
    readonly dragging: boolean;
}

const none = () => ({});

/**
 * A node's handle, on the app's `button`: `<button queryBuilderHandle aria-label="Move rule">`
 * (its accessible name and its icon are yours). The structure's roving focus lives on the handles
 * (one tab stop for the whole query, D8): Up and Down go to the previous and next node, Home and
 * End to the first and last, Left to the parent group, Right into a group. With `dragAndDrop()`
 * it is what the pointer drags, and Space grabs, the arrows move, Enter drops and Escape cancels.
 */
@Directive({
    selector: "[queryBuilderHandle]",
    exportAs: "queryBuilderHandle",
    host: { type: "button" },
})
export class QueryBuilderHandle {
    /** the node (default: the enclosing `[queryBuilderGroup]` or `[queryBuilderRule]`) */
    readonly queryBuilderHandle = input<string | undefined>(undefined);
    private readonly part = bindPart(
        "handle",
        () => this.queryBuilderHandle(),
        none,
    );

    /** what the handle shows */
    readonly state: Signal<HandleState> = computed(() => {
        const [attributes] = this.part.snapshot();
        return {
            nodeId: this.part.nodeId(),
            tabStop: attributes.tabindex === 0,
            disabled: has(attributes, "disabled"),
            dragging: has(attributes, "dragging"),
        };
    });

    constructor() {
        const { context, nodeId } = this.part;
        // once it is rendered, and again for another node: a node moved with the focus on its
        // handle (a keyboard drop) takes it back in its new place, and a node added from the
        // keyboard gets it once its handle is there
        afterRenderEffect(() => {
            const id = nodeId();
            const { engine, store } = context.instance();
            untracked(() => {
                if (store.lost === id) engine.run("focus", { nodeId: id });
                store.flush();
            });
        });
    }
}
