// How the locked and muted nodes look: one class string per part. Colours are palette roles, sizes
// and shapes the theme's --qb-* tokens. A muted node reads `data-muted` (a dashed outline, its
// rows struck through), a locked one `data-disabled` (its controls are disabled already).

export const root =
    "palette-surface grid gap-4 p-4 font-(family-name:--qb-font) text-(length:--qb-size) text-palette-contrast lg:grid-cols-[minmax(0,1fr)_18rem]";

export const group =
    "palette-raised flex flex-col gap-(--qb-gap) rounded-(--qb-radius) border border-(--qb-line) bg-(--qb-group-bg) p-(--qb-group-padding) shadow-(--qb-shadow) data-muted:border-dashed data-muted:shadow-none data-disabled:bg-transparent";

export const header = "flex flex-wrap items-center gap-2";

export const spacer = "flex-1";

export const combinator =
    "rounded-(--qb-rule-radius) border border-(--qb-line) px-2.5 py-1 font-(--qb-header-weight) [text-transform:var(--qb-header-case)] text-palette-accent transition-colors duration-(--qb-motion) hover:bg-(--qb-hover-bg) focus-visible:outline-(length:--qb-focus-width) focus-visible:outline-palette-ring disabled:pointer-events-none";

/** A lock or mute toggle: pressed, it is filled. */
export const toggle = "aria-pressed:bg-palette-soft";

export const rules = "flex flex-col gap-(--qb-gap) ps-(--qb-indent)";

/** A child's row: the branch's elbow (::before) and the line on to the next sibling (::after). */
export const item = [
    "relative",
    "before:pointer-events-none before:absolute before:content-[''] before:top-0 before:h-[calc(var(--qb-handle-size)/2+0.375rem)] before:-start-[calc(var(--qb-indent)/2)] before:w-[calc(var(--qb-indent)/2-0.25rem)]",
    "before:border-s-(length:--qb-branch-width) before:border-b-(length:--qb-branch-width) before:border-(--qb-branch) before:[border-style:var(--qb-branch-style)] before:rounded-es-(--qb-branch-radius)",
    "after:pointer-events-none after:absolute after:content-[''] after:top-0 after:-bottom-(--qb-gap) after:-start-[calc(var(--qb-indent)/2)] after:border-s-(length:--qb-branch-width) after:border-(--qb-branch) after:[border-style:var(--qb-branch-style)] last:after:hidden",
].join(" ");

export const rule =
    "palette-raised flex flex-wrap items-center gap-2 rounded-(--qb-rule-radius) border border-transparent bg-(--qb-rule-bg) p-1.5 data-muted:border-dashed data-muted:border-(--qb-line) data-muted:bg-transparent";

/** Fragiola UI's field row is full width: here it takes its content's, so a rule is one line. */
export const select = "w-auto min-w-32";

export const value = "w-auto min-w-24 flex-1";

export const preview =
    "palette-raised flex flex-col gap-2 self-start rounded-(--qb-radius) border border-(--qb-line) bg-(--qb-group-bg) p-(--qb-group-padding)";

export const previewTitle =
    "font-(--qb-header-weight) [text-transform:var(--qb-header-case)] text-palette-accent";

export const sql =
    "whitespace-pre-wrap break-words font-mono text-sm text-palette-contrast";

export const params = "break-words font-mono text-xs text-palette-contrast";

/** The empty state (`QueryBuilder.Empty`, while the root has no rules): a message, the add actions. */
export const emptyState =
    "flex flex-col items-start gap-2 rounded-(--qb-rule-radius) border border-dashed border-(--qb-line) p-4";

/** A nested group's empty state: compact, on one line. */
export const emptyNested =
    "flex flex-wrap items-center gap-2 rounded-(--qb-rule-radius) border border-dashed border-(--qb-line) px-3 py-1.5";

export const emptyText = "m-0";

export const emptyActions = "flex flex-wrap gap-2";
