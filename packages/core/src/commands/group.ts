// The group commands: add a group, set its combinator and its `not`, and ungroup it (its children
// take its place).
import type { Group } from "../document/query-types";
import { bool, id, index, obj } from "../schema/schema-builders";
import { detach, freeze, insert, replace, withFields } from "../state/store";
import { defineCommand, ok } from "./define";
import {
    editable,
    isFailure,
    newId,
    parentOf,
    refuse,
    unknownCombinator,
    unplaceable,
} from "./rules";

export const groupAdd = defineCommand({
    name: "group.add",
    payloadSchema: obj(
        {
            groupId: id(),
            index: index(),
            id: id(),
            combinator: id(),
            not: bool(),
        },
        ["index", "id", "combinator", "not"],
    ),
    reduce(payload, core) {
        const groupId = newId(core, payload.id);
        if (isFailure(groupId)) return groupId;
        const group: Group = freeze({
            type: "group",
            id: groupId,
            combinator: payload.combinator ?? core.config.combinators[0] ?? "",
            ...(payload.not && { not: true }),
            rules: freeze([]),
        });
        const refused =
            unplaceable(core, group, payload.groupId) ??
            unknownCombinator(core, group.combinator);
        if (refused) return refused;
        insert(core.store, payload.groupId, payload.index, group);
        return ok({ id: groupId });
    },
});

export const groupSetCombinator = defineCommand({
    name: "group.set-combinator",
    payloadSchema: obj({ groupId: id(), combinator: id() }),
    reduce({ groupId, combinator }, core) {
        const group = editable(core, groupId, "group");
        if (isFailure(group)) return group;
        const refused = unknownCombinator(core, combinator);
        if (refused) return refused;
        replace(core.store, withFields(group, { combinator }));
        return ok({ id: groupId });
    },
});

export const groupSetNot = defineCommand({
    name: "group.set-not",
    payloadSchema: obj({ groupId: id(), not: bool() }),
    reduce({ groupId, not }, core) {
        const group = editable(core, groupId, "group");
        if (isFailure(group)) return group;
        replace(core.store, withFields(group, { not: not || undefined }));
        return ok({ id: groupId });
    },
});

export const groupUngroup = defineCommand({
    name: "group.ungroup",
    payloadSchema: obj({ groupId: id() }),
    reduce({ groupId }, core) {
        const group = editable(core, groupId, "group");
        if (isFailure(group)) return group;
        const parent = parentOf(core, groupId);
        if (!parent) return refuse("the root group stays");
        // its children in its place would change what the query means
        if (group.not || group.muted)
            return refuse(`"${groupId}" is negated or muted`);
        const at = parent.rules.indexOf(group);
        detach(core.store, groupId);
        group.rules.forEach((child, i) => {
            insert(core.store, parent.id, at + i, child);
        });
        return ok({ id: parent.id });
    },
});
