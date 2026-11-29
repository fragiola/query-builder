import type { ExampleMeta } from "../meta-types";

export default {
    title: "Nested groups",
    description:
        "Groups inside groups, each with its own combinator and a NOT toggle, drawn with branch lines: the recursion is yours, through the children function.",
    category: "basics",
    order: 2,
    features: [
        "Rules children function",
        "Combinator",
        "Not",
        "group.add",
        "node.group",
        "group.ungroup",
    ],
    docs: "/docs/concepts/document",
} satisfies ExampleMeta;
