// What each opt-in feature owns, by name only (Tree's `FEATURE_KEYS`): its engine actions and its
// `get` / `is` keys. The engine reads it to refuse a key of a feature that is not installed with
// the feature named; the feature's code lives only in its own entry, which the root never imports.

/** Every feature's keys, by the feature's factory name. */
export const FEATURE_KEYS: Readonly<
    Record<
        string,
        { readonly run: readonly string[]; readonly get: readonly string[] }
    >
> = {
    dragAndDrop: { run: ["grab", "drop", "cancel-drag"], get: ["drag"] },
};
