// What each command does, written for an assistant choosing a tool (`describedCommands`). Text an
// app's UI never needs, so it lives on its own subpath (`@fragiola/query-builder/command-descriptions`)
// and the root pays nothing for it.
import type { CommandName } from "../commands/command-types";

/** Every command's description. */
export const commandDescriptions: Readonly<Record<CommandName, string>> = {
    "rule.add":
        "Add a rule to a group (default: last, on the first field with its first operator and default value).",
    "group.add":
        "Add an empty group to a group (default: last, with the first combinator).",
    "rule.set-field":
        "Set a rule's field; its operator, value and value source reset to the field's defaults.",
    "rule.set-operator":
        "Set a rule's operator; the value stays if it fits the operator, else resets.",
    "rule.set-value":
        "Set a rule's value: two bounds for between, an array for in (a comma-joined string is split), null for null checks.",
    "rule.set-value-source":
        "Compare a rule with a value or with another field (its value is then a field name); the value resets.",
    "group.set-combinator":
        "Set the combinator that joins a group's rules (and, or, ...).",
    "group.set-not": "Negate a group, or stop negating it.",
    "node.remove":
        "Remove a rule or a group with its subtree (not the root group).",
    "node.move":
        "Move a rule or a group to an index of a group (its index once moved), never into its own subtree.",
    "node.clone":
        "Copy a rule or a group with new ids (default: right after it); returns the copy's id.",
    "node.group":
        "Wrap a rule or a group in a new group, in its place; returns the new group's id.",
    "group.ungroup":
        "Replace a group with its children, in its parent (not the root group).",
    "node.shift":
        "Move a node one place up or down among its siblings; past the first or last, out of its group.",
    "node.set-disabled":
        "Disable a node (it and its subtree refuse every edit), or enable it again.",
    "node.set-muted":
        "Mute a node (it and its subtree are left out of every format), or unmute it.",
    batch: "Run several commands as one step: all of them or none (the first failure undoes the others).",
};
