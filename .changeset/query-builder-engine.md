---
"@fragiola/query-builder": minor
---

The engine: `createQueryBuilderEngine(model, { features })` gives adapters the structure's roving focus (Up/Down/Home/End/Left/Right over the node handles), focus after adds and removals, announcements as data and every part's attributes (`data-query-builder-part`, `data-query-builder-path`, roles). `dragAndDrop()` from `@fragiola/query-builder/drag-and-drop` moves nodes by pointer (rects measured once, frames batched) and by keyboard (Space, arrows, Enter, Escape), through `node.move`, or copies them with a modifier.
