import type { ExampleMeta } from "../meta-types";

export default {
    title: "Keyboard",
    description:
        "The structure has one tab stop: the arrows move over the rules and groups, and the engine's announcements are worded in a live region of your own.",
    category: "interaction",
    order: 4,
    features: [
        "roving focus",
        "Handle",
        "onAnnounce",
        "live region",
        "focus after add and remove",
    ],
    docs: "/docs/concepts/keyboard-and-accessibility",
} satisfies ExampleMeta;
