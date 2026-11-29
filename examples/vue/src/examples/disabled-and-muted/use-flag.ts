import { useQueryBuilder } from "@fragiola/query-builder-vue";
import { computed, onScopeDispose, shallowRef } from "vue";

/**
 * A node's own flag, and whether flipping it is allowed (`model.can`): a node under a locked group
 * can be neither unlocked nor muted. Read again after every commit, as a primitive string (a ref
 * that changes only when one of the two does).
 */
export function useFlag(nodeId: () => string, flag: "disabled" | "muted") {
    const { model } = useQueryBuilder();
    const read = () => {
        const id = nodeId();
        const on = !!model.get("node-by", { id })?.[flag];
        const allowed =
            flag === "disabled"
                ? model.can("node.set-disabled", { nodeId: id, disabled: !on })
                : model.can("node.set-muted", { nodeId: id, muted: !on });
        // a string: the same snapshot until one of the two changes
        return `${on}:${allowed}`;
    };
    const snapshot = shallowRef(read());
    onScopeDispose(
        model.subscribe(() => {
            snapshot.value = read();
        }),
    );
    const parts = computed(() =>
        snapshot.value.split(":").map((part) => part === "true"),
    );
    return {
        on: computed(() => !!parts.value[0]),
        allowed: computed(() => !!parts.value[1]),
        model,
    };
}
