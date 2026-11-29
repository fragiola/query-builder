import type { ExampleMeta } from "../meta-types";

export default {
    title: "Persistence",
    description:
        "The model is yours: save its document on every change, restore it on the next visit, and show it as JSON beside the builder.",
    category: "data",
    order: 4,
    features: [
        "model.subscribe",
        'get("query-json")',
        "localStorage",
        "a new model to restore",
    ],
    docs: "/docs/concepts/commands",
} satisfies ExampleMeta;
