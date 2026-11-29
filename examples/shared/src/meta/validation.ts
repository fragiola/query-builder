import type { ExampleMeta } from "../meta-types";

export default {
    title: "Validation",
    description:
        "Field and query validators return data, never a block: invalid rules are marked with data-invalid and their reasons are shown beside them.",
    category: "interaction",
    order: 1,
    features: [
        "validator",
        'get("validation-by")',
        "data-invalid",
        "aria-invalid",
        'is("query-valid")',
    ],
    docs: "/docs/concepts/validation",
} satisfies ExampleMeta;
