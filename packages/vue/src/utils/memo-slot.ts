// From Calendar (fragiola/calendar, packages/vue/src/utils/memo-call.ts, `memoSlot`), same author and
// licence. A collection part hands each child's component the slot it calls, and that component
// re-renders when the slot is another function (the identity contract of
// `../guidelines/components/primitives.md#composition`, React's children function in Vue's terms).
// A template's slot is compiled again on every render of its component, but Vue marks one that
// reads nothing but its scope and reactive state as stable (`SlotFlags.STABLE`, the flag Vue itself
// skips a child's update on), so a stable slot is handed as one function for the part's life and
// only a new child calls it. Any other slot (a dynamic one: under a `v-for` or a `v-if`; a render
// function's, which Vue wraps anew on every render) is handed as is, so every child renders again
// with it, as a new inline function does in React (`$stable: true` on a render function's slots
// keeps them, Vue's own hint).
import {
    type ComponentInternalInstance,
    getCurrentInstance,
    type VNodeChild,
} from "vue";

/** Vue's flag on a template's compiled slots that read only their scope and reactive state. */
const STABLE = 1;

/** A slot as a collection part calls it. */
export type SlotCall<Scope> = (scope: Scope) => VNodeChild;

/**
 * Whether the current component's slots are a template's stable ones: the flag the compiled slots
 * object carries on the component's vnode (Vue keeps it on the instance's slots only when the
 * parent's render is compiled too, and a primitive renders through `h`), or `$stable`.
 */
function stable(instance: ComponentInternalInstance | null): boolean {
    const children = instance?.vnode.children as {
        _?: unknown;
        $stable?: unknown;
    } | null;
    return children?._ === STABLE || children?.$stable === true;
}

/**
 * @internal the function a collection part hands its children (call it in `setup`): one for the
 * part's life when its slots are stable (it calls the slot the part holds now), the slot itself
 * otherwise
 */
export function memoSlot<Scope>(
    slots: Readonly<Record<string, unknown>>,
): () => SlotCall<Scope> | undefined {
    const instance = getCurrentInstance();
    const call: SlotCall<Scope> = (scope) =>
        (slots.default as SlotCall<Scope> | undefined)?.(scope);
    return () => {
        const slot = slots.default as SlotCall<Scope> | undefined;
        if (!slot) return undefined;
        return stable(instance) ? call : slot;
    };
}
