import type { ExampleMeta } from "../meta-types";

export default {
    title: "Drag and drop",
    description:
        "Move rules and groups by their handle, with the pointer or the keyboard: the drop indicator shows where they land, and a drop is one node.move.",
    category: "interaction",
    order: 5,
    features: [
        "dragAndDrop()",
        "DropIndicator",
        "data-dragging",
        "data-drop-target",
        "keyboard move",
    ],
    docs: "/docs/guides/drag-and-drop",
} satisfies ExampleMeta;
