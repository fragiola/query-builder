import type { ExampleMeta } from "../meta-types";

export default {
    title: "Disabled and muted",
    description:
        "Lock a rule or a whole group so it refuses edits, or mute it so the formatters leave it out while it stays in the query.",
    category: "interaction",
    order: 2,
    features: [
        "node.set-disabled",
        "node.set-muted",
        "data-disabled",
        "data-muted",
        "formatSql",
    ],
    docs: "/docs/concepts/commands",
} satisfies ExampleMeta;
