// Where the focus goes after an add from an empty state: its button goes away with the state, so
// the focus moves into the new node. The engine already focuses a new node's handle (D8); an
// example that renders no handles focuses the node's first control instead. App logic, no
// framework: every example's empty state calls it the same way.

const FOCUSABLE =
    'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * After an add run from `from` (a button of the empty state): once the new node rendered, the
 * focus in it, on its handle, else on its first control. Nothing moves when the focus is already
 * in it (the engine focused its handle).
 */
export function focusAdded(from: Element, nodeId: string): void {
    // read before the add renders: the empty state, and `from`, are gone then
    const root = from.closest('[data-query-builder-part="root"]');
    const view = from.ownerDocument.defaultView;
    view?.requestAnimationFrame(() => {
        const node = [
            ...(root?.querySelectorAll(
                '[data-query-builder-part="rule"], [data-query-builder-part="group"]',
            ) ?? []),
        ].find((each) => each.getAttribute("data-node-id") === nodeId);
        if (!node || node.contains(from.ownerDocument.activeElement)) return;
        const target =
            node.querySelector<HTMLElement>(
                '[data-query-builder-part="handle"]',
            ) ?? node.querySelector<HTMLElement>(FOCUSABLE);
        target?.focus();
    });
}
