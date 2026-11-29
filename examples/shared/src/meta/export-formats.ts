import type { ExampleMeta } from "../meta-types";

export default {
    title: "MongoDB, JsonLogic and CEL",
    description:
        "The same query as a MongoDB filter, a JsonLogic rule and a CEL expression, each from its own subpath.",
    category: "data",
    order: 2,
    features: ["formatMongoDb", "formatJsonLogic", "formatCel", "subpaths"],
    docs: "/docs/guides/formatting-and-parsing",
} satisfies ExampleMeta;
