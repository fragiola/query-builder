// What each opt-in feature owns, by name only (Tree's `FEATURE_KEYS`): its engine actions. The
// engine reads it to refuse an action of a feature that is not installed with the feature named (a
// read of one is undefined); the feature's code lives only in its own entry, which the root never
// imports.

/** Every feature's engine actions, by the feature's factory name. */
export const FEATURE_KEYS: Readonly<Record<string, readonly string[]>> = {
    dragAndDrop: ["grab", "drop", "cancel-drag"],
};
