import type { ExampleMeta } from "../meta-types";

export default {
    title: "Import from SQL",
    description:
        "Type a SQL WHERE clause and load it as a query: what the parser cannot read is an issue with its position, never a throw.",
    category: "data",
    order: 3,
    features: ["parseSql", "issues", "createQueryBuilderModel"],
    docs: "/docs/guides/formatting-and-parsing",
} satisfies ExampleMeta;
