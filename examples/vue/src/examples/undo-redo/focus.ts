// Where the focus goes back after an undo or a redo: the control that had it, found again by its
// node and its name in the new model (whose nodes keep their ids), else the example's root.

/** A control by its node and its name: what survives a new model, whose nodes keep their ids. */
export interface FocusTarget {
    readonly nodeId: string | null;
    readonly label: string | null;
}

export function focusTarget(root: HTMLElement | null): FocusTarget | null {
    const active = document.activeElement;
    if (!root || !active || !root.contains(active)) return null;
    return {
        nodeId:
            active.closest("[data-node-id]")?.getAttribute("data-node-id") ??
            null,
        label: active.getAttribute("aria-label"),
    };
}

export function restoreFocus(root: HTMLElement | null, target: FocusTarget) {
    if (!root) return;
    if (target.nodeId && target.label) {
        const node = root.querySelector(
            `[data-node-id="${CSS.escape(target.nodeId)}"]`,
        );
        const control = node?.querySelector<HTMLElement>(
            `[aria-label="${CSS.escape(target.label)}"]`,
        );
        if (control) {
            control.focus();
            return;
        }
    }
    // the control is gone (an undone rule), or a button just disabled: keep the keyboard here
    const active = document.activeElement;
    if (!active || active === document.body || active.matches(":disabled")) {
        root.focus();
    }
}
