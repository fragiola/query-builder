import type { ExampleMeta } from "../meta-types";

export default {
    title: "Between and in",
    description:
        "Operators that take two bounds or a list hold an array value: two inputs for between, a list of choices for in.",
    category: "basics",
    order: 4,
    features: ["between", "notBetween", "in", "notIn", "arity", "array values"],
    docs: "/docs/concepts/controls",
} satisfies ExampleMeta;
