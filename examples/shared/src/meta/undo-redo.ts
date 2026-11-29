import type { ExampleMeta } from "../meta-types";

export default {
    title: "Undo and redo",
    description:
        "An undo history over the command bus, as copyable app code: each commit is a step, typing in one value is one step.",
    category: "data",
    order: 5,
    features: ["model.subscribe", "CommandEvent", "undo history", "app policy"],
    docs: "/docs/concepts/commands",
} satisfies ExampleMeta;
