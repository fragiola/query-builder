import type { ExampleMeta } from "../meta-types";

export default {
    title: "Export to SQL",
    description:
        "The query as SQL, parameterized by default, in five dialects: values become placeholders, only configured fields are written.",
    category: "data",
    order: 1,
    features: ["formatSql", "params", "dialect", "placeholders", "skipped"],
    docs: "/docs/guides/sql-safety",
} satisfies ExampleMeta;
