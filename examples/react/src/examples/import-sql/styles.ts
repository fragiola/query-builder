// How the SQL import looks: the clause's form and its issues, then the builder (as in
// nested-groups). Colours are palette roles, sizes and shapes the theme's --qb-* tokens.

export const root =
    "palette-surface flex flex-col gap-4 p-4 font-(family-name:--qb-font) text-(length:--qb-size) text-palette-contrast";

export const group =
    "palette-raised flex flex-col gap-(--qb-gap) rounded-(--qb-radius) border border-(--qb-line) bg-(--qb-group-bg) p-(--qb-group-padding) shadow-(--qb-shadow) data-not:border-palette-ring";

export const header = "flex flex-wrap items-center gap-2";

export const spacer = "flex-1";

const toggle =
    "rounded-(--qb-rule-radius) border border-(--qb-line) px-2.5 py-1 font-(--qb-header-weight) [text-transform:var(--qb-header-case)] text-palette-accent transition-colors duration-(--qb-motion) hover:bg-(--qb-hover-bg) focus-visible:outline-(length:--qb-focus-width) focus-visible:outline-palette-ring disabled:opacity-50";

export const combinator = toggle;

export const not = `${toggle} aria-pressed:bg-palette-accent aria-pressed:text-palette-base`;

export const rules = "flex flex-col gap-(--qb-gap) ps-(--qb-indent)";

/** A child's row: the branch's elbow (::before) and the line on to the next sibling (::after). */
export const item = [
    "relative",
    "before:pointer-events-none before:absolute before:content-[''] before:top-0 before:h-[calc(var(--qb-handle-size)/2+0.375rem)] before:-start-[calc(var(--qb-indent)/2)] before:w-[calc(var(--qb-indent)/2-0.25rem)]",
    "before:border-s-(length:--qb-branch-width) before:border-b-(length:--qb-branch-width) before:border-(--qb-branch) before:[border-style:var(--qb-branch-style)] before:rounded-es-(--qb-branch-radius)",
    "after:pointer-events-none after:absolute after:content-[''] after:top-0 after:-bottom-(--qb-gap) after:-start-[calc(var(--qb-indent)/2)] after:border-s-(length:--qb-branch-width) after:border-(--qb-branch) after:[border-style:var(--qb-branch-style)] last:after:hidden",
].join(" ");

export const rule =
    "palette-raised flex flex-wrap items-center gap-2 rounded-(--qb-rule-radius) bg-(--qb-rule-bg) p-1.5";

export const select = "w-auto min-w-32";

export const value = "w-auto min-w-28 flex-1";

/** The clause, the Load button and what the load said. */
export const form =
    "palette-raised flex flex-col gap-2 rounded-(--qb-radius) border border-(--qb-line) bg-(--qb-group-bg) p-(--qb-group-padding)";

export const textarea = "font-mono text-sm";

export const actions = "flex flex-wrap items-center gap-3";

export const status = "text-palette-accent";

/** The issues: the danger palette, a message per line with the text where it stopped. */
export const issues =
    "palette-danger flex flex-col gap-1 rounded-(--qb-rule-radius) border border-palette-line bg-palette-base p-2 text-palette-contrast";

export const issuesTitle = "font-(--qb-header-weight)";

export const list = "list-inside list-disc";

export const excerpt =
    "rounded-sm bg-palette-soft px-1 font-mono text-palette-contrast";

/** The empty state (`QueryBuilder.Empty`, while the root has no rules): a message, the add actions. */
export const emptyState =
    "flex flex-col items-start gap-2 rounded-(--qb-rule-radius) border border-dashed border-(--qb-line) p-4";

/** A nested group's empty state: compact, on one line. */
export const emptyNested =
    "flex flex-wrap items-center gap-2 rounded-(--qb-rule-radius) border border-dashed border-(--qb-line) px-3 py-1.5";

export const emptyText = "m-0";

export const emptyActions = "flex flex-wrap gap-2";
