// A plain-DOM rendering of a query builder for the engine's tests (jsdom): what an adapter would
// render, every element carrying the parts' attributes from the engine, rendered again on every
// model commit and view change. Rects are faked from each node's place in document order (one row
// of 20 px per node, indented 10 px per level), counted, so a test sees every layout read.
import type {
    AnyFeature,
    Group,
    QueryBuilderEngine,
    QueryNode,
} from "../../src/index";
import { createQueryBuilderEngine } from "../../src/index";
import { modelOf } from "../fixture";

/** A mounted query builder: its model, engine, root element and the layout reads so far. */
export interface Mounted {
    readonly model: ReturnType<typeof modelOf>;
    readonly engine: QueryBuilderEngine;
    readonly root: HTMLElement;
    readonly reads: { count: number };
    /** a node's row in the last render (20 px each, its own row first) */
    row(nodeId: string): number;
    /** the element of a part of a node */
    part(part: string, nodeId: string): HTMLElement;
    /** the element focused */
    focused(): string | null;
    render(): void;
    unmount(): void;
}

const ROW = 20;

/** Mounts a model's query in the document, with the given features. */
export function mount(
    model = modelOf(),
    features: readonly AnyFeature[] = [],
    /** render again on every change (false: the core's work alone, for a bench) */
    live = true,
): Mounted {
    const engine = createQueryBuilderEngine(model, {
        features,
    }) as unknown as QueryBuilderEngine;
    const root = document.createElement("div");
    document.body.append(root);
    const reads = { count: 0 };
    const rows = new Map<string, number>();
    const attrs = (element: HTMLElement, part: string, nodeId?: string) => {
        const attributes = engine.get("part-attributes-by", {
            part: part as never,
            nodeId,
        });
        for (const [name, value] of Object.entries(attributes)) {
            if (value !== undefined) element.setAttribute(name, String(value));
        }
        return element;
    };
    let row = 0;
    const node = (each: QueryNode, level: number): HTMLElement => {
        const element = attrs(
            document.createElement("div"),
            each.type,
            each.id,
        );
        rows.set(each.id, row);
        const top = row++ * ROW;
        const handle = attrs(
            document.createElement("button"),
            "handle",
            each.id,
        );
        element.append(handle);
        if (each.type === "group") {
            const rules = attrs(
                document.createElement("div"),
                "rules",
                each.id,
            );
            for (const child of (each as Group).rules) {
                const item = attrs(
                    document.createElement("div"),
                    "item",
                    child.id,
                );
                item.append(node(child, level + 1));
                rules.append(item);
            }
            element.append(rules);
        }
        const bottom = row * ROW;
        element.getBoundingClientRect = () => {
            reads.count++;
            return {
                top,
                bottom,
                left: level * 10,
                right: 400,
                x: level * 10,
                y: top,
                width: 400 - level * 10,
                height: bottom - top,
                toJSON() {},
            } as DOMRect;
        };
        return element;
    };
    const render = () => {
        const focusedId = document.activeElement?.getAttribute("data-node-id");
        row = 0;
        root.replaceChildren(attrs(document.createElement("div"), "root"));
        root.firstElementChild?.append(node(model.get("query"), 0));
        // keep the focus across the re-render, as an adapter's reconciliation would
        if (focusedId)
            root.querySelector<HTMLElement>(
                `[data-query-builder-part="handle"][data-node-id="${focusedId}"]`,
            )?.focus();
        engine.adapter.flush();
    };
    const stopModel = live ? model.subscribe(render) : () => {};
    const stopView = live ? engine.adapter.subscribe(render) : () => {};
    const detach = engine.adapter.attach(root);
    render();
    return {
        model,
        engine,
        root,
        reads,
        row: (nodeId) => rows.get(nodeId) ?? -1,
        part: (part, nodeId) =>
            root.querySelector<HTMLElement>(
                `[data-query-builder-part="${part}"][data-node-id="${nodeId}"]`,
            ) as HTMLElement,
        focused: () =>
            document.activeElement?.getAttribute("data-node-id") ?? null,
        render,
        unmount() {
            stopModel();
            stopView();
            detach();
            root.remove();
        },
    };
}

/** Presses a key on an element. */
export function key(
    element: Element,
    name: string,
    init: KeyboardEventInit = {},
): KeyboardEvent {
    const event = new KeyboardEvent("keydown", {
        key: name,
        bubbles: true,
        cancelable: true,
        ...init,
    });
    element.dispatchEvent(event);
    return event;
}
