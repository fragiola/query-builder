import type { ExampleMeta } from "../meta-types";

export default {
    title: "Empty query",
    description:
        "A query that starts with no rules: QueryBuilder.Empty shows your empty state while a group has no children, and every format writes its match-all.",
    category: "basics",
    order: 6,
    features: [
        "QueryBuilder.Empty",
        "empty state",
        "match-all",
        "formatSql",
        "formatMongoDb",
        "formatJsonLogic",
        "formatCel",
    ],
    docs: "/docs/guides/empty-state",
} satisfies ExampleMeta;
