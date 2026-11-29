// From Calendar (fragiola/calendar, packages/vue/src/utils/render.ts, its copy of Tree's and
// Dockable's), same author and licence. The query builder's primitives set no structural style, so
// the consumer's `class` and `style` merge as Vue merges them.
import {
    type Component,
    type FunctionalComponent,
    getCurrentInstance,
    h,
    mergeProps,
    onBeforeMount,
    type Slot,
    type VNode,
    type VNodeChild,
} from "vue";

/** The element behind a template ref: the element itself, or a component's root element. */
export function toElement(value: unknown): HTMLElement | null {
    if (value === null || typeof value !== "object") return null;
    // `nodeType`, not `instanceof HTMLElement`: an element may belong to another window (an iframe)
    if ((value as { nodeType?: unknown }).nodeType === 1) {
        return value as HTMLElement;
    }
    const root = (value as { $el?: unknown }).$el;
    return root !== null &&
        typeof root === "object" &&
        (root as { nodeType?: unknown }).nodeType === 1
        ? (root as HTMLElement)
        : null;
}

/** A function template ref, as a primitive puts it on its element. */
export type ElementRef = (value: unknown) => void;

/**
 * A function template ref that calls `attach` with the element once it is there, and the cleanup
 * it returns when the element goes away or changes. Vue calls a function ref on every patch; only a
 * change reaches `attach`.
 */
export function elementRef(
    attach: (element: HTMLElement) => (() => void) | undefined,
): ElementRef {
    let current: HTMLElement | null = null;
    let cleanup: (() => void) | undefined;
    return (value: unknown) => {
        const element = toElement(value);
        if (element === current) return;
        cleanup?.();
        current = element;
        cleanup = element ? attach(element) : undefined;
    };
}

/**
 * Runs `start` on the client only: before the component mounts (a server render never mounts, so
 * it never subscribes to anything it could not unsubscribe from), or at once outside a component.
 */
export function onClient(start: () => void): void {
    if (getCurrentInstance()) onBeforeMount(start);
    else start();
}

/** A component (or a tag) a primitive renders instead of its own element: the `as` prop. */
export type AsProp = string | Component;

/** What a primitive's `render` scoped slot receives. */
export interface RenderSlotProps<State> {
    /**
     * what goes on your element (`v-bind="props"`): the primitive's ARIA, `data-*`, listeners,
     * your `class`/`style` and attributes, and its template ref
     */
    props: Record<string, unknown>;
    /** the primitive's state */
    state: State;
    /**
     * the primitive's content, as a node of one stable component (`<component :is="children" />`,
     * or `h(children)`): its type never changes between renders, so the content never remounts
     */
    children: VNode;
}

/** Renders a primitive's content inside its `render` slot: one component type for every render. */
const PrimitiveChildren: FunctionalComponent<{
    content?: (() => VNodeChild) | undefined;
}> = (props) => props.content?.();
PrimitiveChildren.props = ["content"];

/** The slots every primitive accepts: `render` replaces its element. */
export interface RenderSlot<State> {
    /** replaces the rendered element (never `asChild`): bind `props` on your own element */
    render?: (scope: RenderSlotProps<State>) => VNode[];
}

interface RenderOptions<State> {
    /** the element rendered by default */
    tag: string;
    /** the consumer's `as` prop */
    as?: AsProp | undefined;
    /** the consumer's fallthrough attributes: `class`, `style`, listeners, ARIA, … */
    attrs: Record<string, unknown>;
    /** the consumer's `render` slot */
    render?: Slot | undefined;
    state: State;
    /** the primitive's own props: ARIA, data-*, listeners */
    props: Record<string, unknown>;
    /** the primitive's template ref */
    ref?: ElementRef | undefined;
    /** the primitive's content */
    children?: (() => VNodeChild) | undefined;
}

/**
 * Renders a primitive's element: merges the consumer's attributes over the primitive's
 * (listeners composed, internal first; classes and styles joined), puts the primitive's template
 * ref on it, and applies `as` or the `render` slot.
 */
export function renderElement<State>(
    options: RenderOptions<State>,
): VNodeChild {
    const { state, children } = options;
    const merged = mergeProps(options.props, options.attrs);
    if (options.ref) merged.ref = options.ref;
    if (options.render) {
        return options.render({
            props: merged,
            state,
            children: h(PrimitiveChildren, { content: children }),
        } satisfies RenderSlotProps<State>);
    }
    const as = options.as ?? options.tag;
    if (typeof as === "string") {
        return h(as, merged, children ? [children()] : undefined);
    }
    return h(as, merged, children ? { default: children } : undefined);
}
