import { computed, effect, signal } from "@angular/core";
import { injectQueryBuilder } from "@fragiola/query-builder-angular";

/**
 * A node's own flag, and whether flipping it is allowed (`model.can`): a node under a locked group
 * can be neither unlocked nor muted. Read again after every commit, as a primitive string (a
 * signal that changes only when one of the two does). Call it in an injection context.
 */
export function injectFlag(nodeId: () => string, flag: "disabled" | "muted") {
    const { model } = injectQueryBuilder();
    const snapshot = signal("false:false");
    effect((onCleanup) => {
        const current = model();
        const id = nodeId();
        const read = () => {
            const on = !!current.get("node-by", { id })?.[flag];
            const allowed =
                flag === "disabled"
                    ? current.can("node.set-disabled", {
                          nodeId: id,
                          disabled: !on,
                      })
                    : current.can("node.set-muted", { nodeId: id, muted: !on });
            // a string: the same snapshot until one of the two changes
            snapshot.set(`${on}:${allowed}`);
        };
        read();
        onCleanup(current.subscribe(read));
    });
    const parts = computed(() =>
        snapshot()
            .split(":")
            .map((part) => part === "true"),
    );
    return {
        on: computed(() => !!parts()[0]),
        allowed: computed(() => !!parts()[1]),
        model,
    };
}
