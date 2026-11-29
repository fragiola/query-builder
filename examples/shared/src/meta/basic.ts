import type { ExampleMeta } from "../meta-types";

export default {
    title: "Basic",
    description:
        "A query of rules joined by a combinator: you render the field, operator and value controls on Fragiola UI, and the part hooks wire them.",
    category: "basics",
    order: 1,
    features: [
        "QueryBuilder.Root",
        "Group",
        "Rules",
        "Rule",
        "useRuleField",
        "useRuleOperator",
        "useRuleValue",
        "rule.add",
        "node.remove",
    ],
    docs: "/docs/getting-started/first-query-builder",
} satisfies ExampleMeta;
