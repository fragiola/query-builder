import type { ExampleMeta } from "../meta-types";

export default {
    title: "Max levels",
    description:
        "A query limited to three levels of groups: adding a group past the limit is refused, and the button says why.",
    category: "interaction",
    order: 3,
    features: ["maxLevels", "model.can", "model.check", "refused"],
    docs: "/docs/concepts/config-and-datatypes",
} satisfies ExampleMeta;
