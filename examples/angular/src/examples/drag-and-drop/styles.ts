// How drag and drop looks: one class string per part. Colours are palette roles, sizes and shapes
// the theme's --qb-* tokens. The drop indicator reads its `data-position` (a --qb-drop line above
// or below a node, an outline around a group it drops into), a dragged node its `data-dragging`;
// the branch lines are each item's ::before (the elbow to its row) and ::after (the line down to
// the next sibling).

export const root =
    "palette-surface flex flex-col gap-4 p-4 font-(family-name:--qb-font) text-(length:--qb-size) text-palette-contrast";

export const group =
    "palette-raised relative flex flex-col gap-(--qb-gap) rounded-(--qb-radius) border border-(--qb-line) bg-(--qb-group-bg) p-(--qb-group-padding) shadow-(--qb-shadow) data-dragging:border-dashed data-dragging:opacity-60";

export const header = "flex flex-wrap items-center gap-2";

export const spacer = "flex-1";

const toggle =
    "rounded-(--qb-rule-radius) border border-(--qb-line) px-2.5 py-1 font-(--qb-header-weight) [text-transform:var(--qb-header-case)] text-palette-accent transition-colors duration-(--qb-motion) hover:bg-(--qb-hover-bg) focus-visible:outline-(length:--qb-focus-width) focus-visible:outline-palette-ring disabled:opacity-50";

export const combinator = toggle;

export const rules = "flex flex-col gap-(--qb-gap) ps-(--qb-indent)";

/** A child's row: the branch's elbow (::before) and the line on to the next sibling (::after). */
export const item = [
    "relative",
    "before:pointer-events-none before:absolute before:content-[''] before:top-0 before:h-[calc(var(--qb-handle-size)/2+0.375rem)] before:-start-[calc(var(--qb-indent)/2)] before:w-[calc(var(--qb-indent)/2-0.25rem)]",
    "before:border-s-(length:--qb-branch-width) before:border-b-(length:--qb-branch-width) before:border-(--qb-branch) before:[border-style:var(--qb-branch-style)] before:rounded-es-(--qb-branch-radius)",
    "after:pointer-events-none after:absolute after:content-[''] after:top-0 after:-bottom-(--qb-gap) after:-start-[calc(var(--qb-indent)/2)] after:border-s-(length:--qb-branch-width) after:border-(--qb-branch) after:[border-style:var(--qb-branch-style)] last:after:hidden",
].join(" ");

export const rule =
    "palette-raised relative flex flex-wrap items-center gap-2 rounded-(--qb-rule-radius) bg-(--qb-rule-bg) p-1.5 data-dragging:opacity-60 data-dragging:outline-dashed data-dragging:outline-1 data-dragging:outline-(--qb-line)";

/** Fragiola UI's field row is full width: here it takes its content's, so a rule is one line. */
export const select = "w-auto min-w-32";

export const value = "w-auto min-w-28 flex-1";

/** A node's handle: what the pointer drags, and the keyboard's grab (Space). */
export const handle =
    "inline-flex size-(--qb-handle-size) shrink-0 cursor-grab touch-none items-center justify-center rounded-(--qb-rule-radius) text-palette-accent hover:bg-(--qb-hover-bg) focus-visible:outline-(length:--qb-focus-width) focus-visible:outline-offset-1 focus-visible:outline-palette-ring data-dragging:cursor-grabbing [&_svg]:size-4";

/** Where the drop lands: a line in the gap above or below the node, or an outline inside it. */
export const dropIndicator = [
    "pointer-events-none absolute inset-x-0 z-10 rounded-full bg-(--qb-drop) h-(--qb-drop-width)",
    "data-[position=before]:top-[calc(var(--qb-gap)/-2)] data-[position=before]:-translate-y-1/2",
    "data-[position=after]:bottom-[calc(var(--qb-gap)/-2)] data-[position=after]:translate-y-1/2",
    "data-[position=inside]:inset-0 data-[position=inside]:h-auto data-[position=inside]:translate-y-0 data-[position=inside]:rounded-[inherit] data-[position=inside]:bg-transparent data-[position=inside]:outline-(length:--qb-drop-width) data-[position=inside]:-outline-offset-(--qb-drop-width) data-[position=inside]:outline-(--qb-drop) data-[position=inside]:outline-solid",
].join(" ");

export const footer = "flex flex-col gap-2";

export const help =
    "text-sm text-palette-contrast [&_kbd]:rounded-(--qb-rule-radius) [&_kbd]:border [&_kbd]:border-(--qb-line) [&_kbd]:px-1 [&_kbd]:font-mono [&_kbd]:text-xs";

/** The live region: what the engine announced, in the app's words. */
export const announcer =
    "min-h-6 rounded-(--qb-rule-radius) border border-dashed border-(--qb-line) px-2 py-0.5 text-sm text-palette-contrast";

/** The empty state (`QueryBuilder.Empty`, while the root has no rules): a message, the add actions. */
export const emptyState =
    "flex flex-col items-start gap-2 rounded-(--qb-rule-radius) border border-dashed border-(--qb-line) p-4";

/** A nested group's empty state: compact, on one line. */
export const emptyNested =
    "flex flex-wrap items-center gap-2 rounded-(--qb-rule-radius) border border-dashed border-(--qb-line) px-3 py-1.5";

export const emptyText = "m-0";

export const emptyActions = "flex flex-wrap gap-2";
