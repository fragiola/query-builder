// How the multi-value example looks: one class string per part. Colours are palette roles, sizes
// and shapes the theme's --qb-* tokens.

export const root =
    "palette-surface flex flex-col gap-(--qb-gap) p-4 font-(family-name:--qb-font) text-(length:--qb-size) text-palette-contrast";

export const group =
    "palette-raised flex flex-col gap-(--qb-gap) rounded-(--qb-radius) border border-(--qb-line) bg-(--qb-group-bg) p-(--qb-group-padding) shadow-(--qb-shadow)";

export const header = "flex flex-wrap items-center gap-2";

export const combinator =
    "rounded-(--qb-rule-radius) border border-(--qb-line) px-2.5 py-1 font-(--qb-header-weight) [text-transform:var(--qb-header-case)] text-palette-accent hover:bg-(--qb-hover-bg) focus-visible:outline-(length:--qb-focus-width) focus-visible:outline-palette-ring";

export const rules = "flex flex-col gap-(--qb-gap)";

export const rule =
    "palette-raised flex flex-wrap items-center gap-2 rounded-(--qb-rule-radius) bg-(--qb-rule-bg) p-1.5 data-invalid:ring-1 data-invalid:ring-palette-ring";

export const select = "w-auto min-w-36";

export const value = "w-auto min-w-40 flex-1";

/** A between's bound, and the word between the two. */
export const bound = "w-36";

export const and = "text-palette-accent";

/** A select's list: the options' checkboxes in a row. */
export const choices =
    "m-0 flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 border-0 px-1 py-0";

/** A typed list: its chips, then the input that adds one. */
export const words =
    "m-0 min-w-0 border-0 p-0 flex flex-1 flex-wrap items-center gap-1.5";

export const chips = "flex flex-wrap items-center gap-1.5";

export const chip =
    "inline-flex items-center gap-1 rounded-(--qb-rule-radius) border border-(--qb-line) ps-2 text-palette-contrast";

export const draft = "w-32";

/** The document's values, as the model holds them. */
export const values =
    "overflow-x-auto rounded-(--qb-rule-radius) border border-(--qb-line) bg-(--qb-rule-bg) p-2 font-mono text-xs text-palette-contrast";

/** The empty state (`QueryBuilder.Empty`, while the root has no rules): a message, the add actions. */
export const emptyState =
    "flex flex-col items-start gap-2 rounded-(--qb-rule-radius) border border-dashed border-(--qb-line) p-4";

/** A nested group's empty state: compact, on one line. */
export const emptyNested =
    "flex flex-wrap items-center gap-2 rounded-(--qb-rule-radius) border border-dashed border-(--qb-line) px-3 py-1.5";

export const emptyText = "m-0";

export const emptyActions = "flex flex-wrap gap-2";
