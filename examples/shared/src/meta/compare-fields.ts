import type { ExampleMeta } from "../meta-types";

export default {
    title: "Compare fields",
    description:
        "A rule may compare its field with another field instead of a value: the value source picks which, and the value becomes a field name.",
    category: "basics",
    order: 5,
    features: [
        "valueSources",
        "comparableFields",
        "useRuleValueSource",
        "rule.set-value-source",
    ],
    docs: "/docs/concepts/controls",
} satisfies ExampleMeta;
