// The drag-and-drop feature (D11): move a node by pointer or by keyboard, through `node.move` (or
// `node.clone` with the copy modifier), one commit at the drop. Pointer Events with the pointer
// captured on the root; every node's rect is measured once, when the drag starts, so a pointer move
// reads no layout (H6); the target is worked out once an animation frame of the root's
// `defaultView`. A target is offered only when `model.can` accepts its command (a middleware's veto
// hides it). By keyboard: Space grabs, the arrows go through every place the node may take, Enter
// drops, Escape cancels.
import type { CommandResult, Placement } from "../../commands/command-types";
import type { Group, QueryNode } from "../../document/query-types";
import type { Feature } from "../feature-types";

// results built here, not imported from the root's modules: the entry shares no chunk with the root
const ok = (id: string): CommandResult => ({ ok: true, value: { id } });
const refused = (message: string): CommandResult => ({
    ok: false,
    error: { code: "refused", message },
});

const HANDLE = '[data-query-builder-part="handle"]';

/** Where a drop lands, relative to the node under the pointer. */
export type DropPosition = "before" | "after" | "inside";

/** A drag in progress (`engine.get("drag")`). */
export interface DragState {
    /** the node dragged */
    readonly nodeId: string;
    readonly keyboard: boolean;
    /** the copy modifier is held: the drop copies */
    readonly copy: boolean;
    /** where it would drop (null: over no valid target, the indicator hidden) */
    readonly to: Placement | null;
    /** the node the target is beside or inside, and how */
    readonly targetId: string | null;
    readonly position: DropPosition | null;
}

/** The options of `dragAndDrop()`. */
export interface DragAndDropOptions {
    /** the modifier that makes a drop copy (`node.clone`): none by default */
    readonly copyKey?: "altKey" | "ctrlKey" | "metaKey" | "shiftKey";
    /** how far (px) a press moves before it is a drag (default 3) */
    readonly threshold?: number;
}

/** The feature's engine keys. */
export interface DragAndDropRun {
    /** grabs a node, as Space does on its handle */
    grab: { nodeId: string };
    /** drops the drag where it is */
    drop: undefined;
    /** cancels the drag: nothing is committed */
    "cancel-drag": undefined;
}

/** The feature's engine reads. */
export interface DragAndDropGet {
    drag: { payload: undefined; result: DragState | null };
}

interface Rect {
    readonly id: string;
    readonly group: boolean;
    /** a group's head ends where its first child starts */
    head?: number;
    /** below its last child: after the group (a gap between children is inside it) */
    tail?: number;
    readonly top: number;
    readonly bottom: number;
    readonly left: number;
    readonly right: number;
}

/** The pointer and keyboard drag and drop of the structure's nodes. */
export function dragAndDrop(
    options: DragAndDropOptions = {},
): Feature<DragAndDropRun, DragAndDropGet> {
    return {
        name: "dragAndDrop",
        setup(kit) {
            const { model } = kit;
            let drag: DragState | null = null;
            let rects: Rect[] = [];
            let frame = 0;
            let point = { x: 0, y: 0, copy: false };
            let stop: (() => void) | undefined;
            const view = () => kit.root()?.ownerDocument.defaultView;
            const nodeOf = (id: string) => model.get("node-by", { id });
            const parentOf = (nodeId: string) =>
                model.get("node-parent-by", { nodeId });
            /** The command a drop to `to` runs. */
            const command = (to: Placement): [string, object] =>
                drag?.copy
                    ? ["node.clone", { nodeId: drag.nodeId, to }]
                    : ["node.move", { nodeId: drag?.nodeId, to }];
            const allowed = (to: Placement) => {
                const [name, payload] = command(to);
                return model.can(name as "node.move", payload as never);
            };
            /** Points the drag at a target (none: null), telling the view and the app when it changed. */
            const update = (
                to: Placement | null,
                targetId: string | null = to ? to.groupId : null,
                position: DropPosition | null = to ? "inside" : null,
            ) => {
                if (
                    !drag ||
                    (to?.groupId === drag.to?.groupId &&
                        to?.index === drag.to?.index &&
                        position === drag.position)
                ) {
                    return;
                }
                drag = { ...drag, to, targetId, position };
                kit.changed();
                kit.announce({ kind: "drag-over", nodeId: drag.nodeId, to });
            };
            /** The placement before, after or inside a node (an index once placed). */
            const placementOf = (
                id: string,
                position: DropPosition,
            ): Placement | null => {
                const target = nodeOf(id);
                if (!target || !drag) return null;
                if (position === "inside") {
                    const group = target as Group;
                    const length = group.rules.filter(
                        (each) => each.id !== drag?.nodeId,
                    ).length;
                    return {
                        groupId: id,
                        index: drag.copy ? group.rules.length : length,
                    };
                }
                const parent = parentOf(id);
                if (!parent) return null;
                let index =
                    parent.rules.indexOf(target) +
                    (position === "after" ? 1 : 0);
                const from = parent.rules.findIndex(
                    (each) => each.id === drag?.nodeId,
                );
                // a move in the same group: the index once the node left its place
                if (!drag.copy && from >= 0 && from < index) index--;
                return { groupId: parent.id, index };
            };
            /**
             * The target under a point, from the rects measured at the start: the innermost node
             * there. A rule's upper half is before it, its lower half after it. A group's own head
             * (above its first child) is inside it, but for its top quarter, before it; below its
             * children, after it. The root has no before or after: it is inside.
             */
            const targetAt = (x: number, y: number) => {
                let best: Rect | undefined;
                for (const rect of rects) {
                    if (
                        y >= rect.top &&
                        y < rect.bottom &&
                        x >= rect.left &&
                        x < rect.right &&
                        (!best ||
                            rect.bottom - rect.top < best.bottom - best.top)
                    ) {
                        best = rect;
                    }
                }
                if (!best) return null;
                const root = !parentOf(best.id);
                const head = best.head ?? best.bottom;
                const position: DropPosition = !best.group
                    ? y < (best.top + best.bottom) / 2
                        ? "before"
                        : "after"
                    : root
                      ? "inside"
                      : y >= (best.tail ?? head)
                        ? "after"
                        : y < best.top + (head - best.top) / 4
                          ? "before"
                          : "inside";
                return { targetId: best.id, position };
            };
            const onFrame = () => {
                frame = 0;
                if (!drag) return;
                if (drag.copy !== point.copy) {
                    // the modifier changed: the same place is another command
                    drag = {
                        ...drag,
                        copy: point.copy,
                        to: null,
                        position: null,
                    };
                }
                const found = targetAt(point.x, point.y);
                const to = found && placementOf(found.targetId, found.position);
                if (to && allowed(to))
                    update(to, found.targetId, found.position);
                else update(null, null, null);
            };
            const end = (commit: boolean): CommandResult => {
                if (!drag) return refused("no drag");
                const { nodeId, to } = drag;
                let result: CommandResult = ok(nodeId);
                if (frame) view()?.cancelAnimationFrame(frame);
                frame = 0;
                stop?.();
                stop = undefined;
                if (commit && to) {
                    const [name, payload] = command(to);
                    result = model.run(name as "node.move", payload as never);
                }
                drag = null;
                kit.changed();
                kit.announce({
                    kind: commit && to && result.ok ? "drop" : "cancel",
                    nodeId,
                    to: commit ? to : null,
                });
                if (commit && result.ok)
                    kit.focus((result as { value: { id: string } }).value.id);
                return result;
            };
            const start = (nodeId: string, keyboard: boolean, copy = false) => {
                drag = {
                    nodeId,
                    keyboard,
                    copy,
                    to: null,
                    targetId: null,
                    position: null,
                };
                kit.announce({ kind: "grab", nodeId });
                kit.changed();
            };
            /** Every place the dragged node may take, in document order (the keyboard's stops). */
            const places = (): Placement[] => {
                const all: Placement[] = [];
                const visit = (node: QueryNode) => {
                    if (node.type !== "group" || node.id === drag?.nodeId)
                        return;
                    const rules = node.rules.filter(
                        (each) => each.id !== drag?.nodeId,
                    );
                    for (let i = 0; i <= rules.length; i++) {
                        all.push({ groupId: node.id, index: i });
                        const next = rules[i];
                        if (next) visit(next);
                    }
                };
                visit(model.get("query"));
                return all.filter(allowed);
            };
            const step = (by: number) => {
                if (!drag) return;
                const all = places();
                const at = all.findIndex(
                    (place) =>
                        place.groupId === drag?.to?.groupId &&
                        place.index === drag?.to?.index,
                );
                const next =
                    all[Math.min(Math.max(at + by, 0), all.length - 1)];
                if (next) update(next);
            };
            const grab = (nodeId: string, dry: boolean): CommandResult => {
                const node = nodeOf(nodeId);
                const parent = parentOf(nodeId);
                if (
                    drag ||
                    !node ||
                    !parent ||
                    model.is("node-disabled", { nodeId })
                ) {
                    return refused(`"${nodeId}" cannot be grabbed`);
                }
                if (!dry) {
                    start(nodeId, true);
                    update({
                        groupId: parent.id,
                        index: parent.rules.indexOf(node),
                    });
                }
                return ok(nodeId);
            };
            /** Drops (`commit`) or cancels the drag, or, dry, says whether there is one. */
            const finish = (commit: boolean, dry: boolean) =>
                !drag
                    ? refused("no drag")
                    : dry
                      ? ok(drag.nodeId)
                      : end(commit);
            const press = (event: PointerEvent, nodeId: string) => {
                if (drag || event.button !== 0 || !event.isPrimary) return;
                // a press that never ended (released outside the root) ends now
                stop?.();
                stop = undefined;
                const root = kit.root();
                const host = view();
                if (
                    !root ||
                    !host ||
                    !parentOf(nodeId) ||
                    model.is("node-disabled", { nodeId })
                )
                    return;
                const { pointerId, clientX, clientY } = event;
                const threshold = options.threshold ?? 3;
                const onMove = (move: PointerEvent) => {
                    if (move.pointerId !== pointerId) return;
                    point = {
                        x: move.clientX,
                        y: move.clientY,
                        copy: options.copyKey ? move[options.copyKey] : false,
                    };
                    if (!drag) {
                        if (
                            Math.hypot(
                                move.clientX - clientX,
                                move.clientY - clientY,
                            ) < threshold
                        )
                            return;
                        // the start: every node's rect, measured once
                        rects = [
                            ...root.querySelectorAll<HTMLElement>(
                                '[data-query-builder-part="rule"],[data-query-builder-part="group"]',
                            ),
                        ].map((element) => {
                            const { top, bottom, left, right } =
                                element.getBoundingClientRect();
                            return {
                                id: element.getAttribute("data-node-id") ?? "",
                                group:
                                    element.getAttribute(
                                        "data-query-builder-part",
                                    ) === "group",
                                top,
                                bottom,
                                left,
                                right,
                            };
                        });
                        // a group's head: down to the top of its first child
                        const byId = new Map(
                            rects.map((rect) => [rect.id, rect]),
                        );
                        for (const rect of rects) {
                            const parent = byId.get(
                                parentOf(rect.id)?.id ?? "",
                            );
                            if (parent) {
                                parent.head = Math.min(
                                    parent.head ?? rect.top,
                                    rect.top,
                                );
                                parent.tail = Math.max(
                                    parent.tail ?? rect.bottom,
                                    rect.bottom,
                                );
                            }
                        }
                        root.setPointerCapture?.(pointerId);
                        start(nodeId, false, point.copy);
                    }
                    if (!frame) frame = host.requestAnimationFrame(onFrame);
                };
                const onUp = (up: PointerEvent) => {
                    if (up.pointerId !== pointerId) return;
                    if (drag) {
                        if (frame) {
                            host.cancelAnimationFrame(frame);
                            onFrame();
                        }
                        end(true);
                    } else stop?.();
                };
                const onCancel = () => (drag ? end(false) : stop?.());
                const listeners: [string, EventListener][] = [
                    ["pointermove", onMove as EventListener],
                    ["pointerup", onUp as EventListener],
                    ["pointercancel", onCancel],
                    ["lostpointercapture", onCancel],
                ];
                for (const [type, listener] of listeners)
                    root.addEventListener(type, listener);
                stop = () => {
                    for (const [type, listener] of listeners)
                        root.removeEventListener(type, listener);
                    root.releasePointerCapture?.(pointerId);
                };
            };

            return {
                run: {
                    grab: ({ nodeId }: { nodeId: string }, dry: boolean) =>
                        grab(nodeId, dry),
                    drop: (_: undefined, dry: boolean) => finish(true, dry),
                    "cancel-drag": (_: undefined, dry: boolean) =>
                        finish(false, dry),
                },
                get: { drag: () => drag },
                keydown(event, nodeId) {
                    if (!drag)
                        return event.key === " " && grab(nodeId, false).ok;
                    if (!drag.keyboard) {
                        if (event.key === "Escape") end(false);
                        return event.key === "Escape";
                    }
                    switch (event.key) {
                        case "ArrowUp":
                        case "ArrowDown":
                            step(event.key === "ArrowUp" ? -1 : 1);
                            return true;
                        case "Enter":
                        case " ":
                            end(true);
                            return true;
                        case "Escape":
                        case "Tab":
                            end(false);
                            return event.key === "Escape";
                        default:
                            return false;
                    }
                },
                attach(element) {
                    const onPress = (event: PointerEvent) => {
                        const nodeId = (
                            event.target as Element | null
                        )?.matches?.(HANDLE)
                            ? (event.target as Element).getAttribute(
                                  "data-node-id",
                              )
                            : null;
                        if (nodeId) press(event, nodeId);
                    };
                    element.addEventListener("pointerdown", onPress);
                    return () => {
                        element.removeEventListener("pointerdown", onPress);
                        // detached mid-drag: cancelled, nothing committed
                        if (drag) end(false);
                        stop?.();
                        stop = undefined;
                    };
                },
                attributes(part, nodeId, attributes) {
                    if (!drag || nodeId === undefined) return;
                    if (
                        nodeId === drag.nodeId &&
                        part !== "rules" &&
                        part !== "item"
                    ) {
                        attributes["data-dragging"] = "";
                    }
                    if (part === "rules" && drag.to?.groupId === nodeId) {
                        attributes["data-drop-target"] = "";
                    }
                },
            };
        },
    };
}
