// The engine's announcements in words, for an app's live region: the package says what happened
// as data (`{ kind, nodeId, to }`), the words are the app's. Copy this file and change it freely.
import type {
    Announcement,
    QueryBuilderModel,
} from "@fragiola/query-builder-angular";

/** What a node is called in an announcement: "rule 2 of 3" or "group 1 of 2". */
function nodeName(model: QueryBuilderModel, nodeId: string): string {
    const node = model.get("node-by", { id: nodeId });
    const parent = model.get("node-parent-by", { nodeId });
    if (!node) return "the item";
    if (!parent) return "the query";
    const at = parent.rules.indexOf(node) + 1;
    return `${node.type} ${at} of ${parent.rules.length}`;
}

/** The text of an announcement, or nothing for one the app keeps quiet about. */
export function announcementText(
    model: QueryBuilderModel,
    announcement: Announcement,
): string | undefined {
    const name = nodeName(model, announcement.nodeId);
    switch (announcement.kind) {
        case "rule.add":
        case "group.add":
        case "node.clone":
            return `Added ${name}.`;
        case "node.remove":
            return "Removed.";
        case "grab":
            return `Grabbed ${name}. Use the arrow keys to move it, Enter to drop, Escape to cancel.`;
        case "drag-over":
            return announcement.to
                ? `Position ${announcement.to.index + 1} in ${nodeName(model, announcement.to.groupId)}.`
                : "No place to drop here.";
        case "drop":
        case "node.move":
            return `Moved to ${name}.`;
        case "cancel":
            return "Move cancelled.";
        default:
            return undefined;
    }
}
