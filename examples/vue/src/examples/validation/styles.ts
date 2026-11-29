// How the validation example looks: one class string per part. Colours are palette roles, sizes
// and shapes the theme's --qb-* tokens. An invalid rule is marked by its ring and its reasons (in
// the danger palette); the rule's own `palette-raised` keeps its controls in their palette.

export const root =
    "palette-surface flex flex-col gap-(--qb-gap) p-4 font-(family-name:--qb-font) text-(length:--qb-size) text-palette-contrast";

export const group =
    "palette-raised flex flex-col gap-(--qb-gap) rounded-(--qb-radius) border border-(--qb-line) bg-(--qb-group-bg) p-(--qb-group-padding) shadow-(--qb-shadow)";

export const header = "flex flex-wrap items-center gap-2";

export const spacer = "flex-1";

export const combinator =
    "rounded-(--qb-rule-radius) border border-(--qb-line) px-2.5 py-1 font-(--qb-header-weight) [text-transform:var(--qb-header-case)] text-palette-accent hover:bg-(--qb-hover-bg) focus-visible:outline-(length:--qb-focus-width) focus-visible:outline-palette-ring";

/** The query's status: green while valid, danger while not. */
export const status = (valid: boolean) =>
    valid ? "palette-green gap-1" : "palette-danger gap-1";

export const rules = "flex flex-col gap-(--qb-gap)";

export const rule =
    "palette-raised flex flex-wrap items-center gap-2 rounded-(--qb-rule-radius) bg-(--qb-rule-bg) p-1.5 data-invalid:ring-1 data-invalid:ring-palette-ring";

export const select = "w-auto min-w-36";

export const value = "w-auto min-w-40 flex-1";

/** A node's reasons: on their own line, hidden while there are none. */
export const reasons =
    "palette-danger basis-full list-none ps-1 text-sm text-palette-accent empty:hidden";

/** The empty state (`QueryBuilder.Empty`, while the root has no rules): a message, the add actions. */
export const emptyState =
    "flex flex-col items-start gap-2 rounded-(--qb-rule-radius) border border-dashed border-(--qb-line) p-4";

/** A nested group's empty state: compact, on one line. */
export const emptyNested =
    "flex flex-wrap items-center gap-2 rounded-(--qb-rule-radius) border border-dashed border-(--qb-line) px-3 py-1.5";

export const emptyText = "m-0";

export const emptyActions = "flex flex-wrap gap-2";
