---
"@fragiola/query-builder": patch
"@fragiola/query-builder-react": minor
"@fragiola/query-builder-vue": minor
"@fragiola/query-builder-angular": minor
---

An empty state for a group with no children: `QueryBuilder.Empty` in React and Vue, `*queryBuilderEmpty` in Angular (in `QUERY_BUILDER`), render your content (a message, "Add rule") only while their group has no children, beside its `Rules`, with no text or role of their own. Each defaults to the enclosing group, else the root, and takes a `nodeId`; it re-renders only when the group's emptiness changes. The core's `get("part-attributes-by", { part: "empty", nodeId })` gives its attributes (`data-query-builder-part="empty"`, the group's `data-node-id` and `data-query-builder-path`, `data-disabled`).
