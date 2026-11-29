// The commands on any node: remove, move, clone, wrap in a group, shift, disable and mute.
import type { Group, QueryNode } from "../document/query-types";
import { bool, id, index, obj, oneOf } from "../schema/schema-builders";
import {
    ancestorIds,
    detach,
    insert,
    replace,
    withFields,
} from "../state/store";
import type { Placement } from "./command-types";
import { defineCommand, type ModelCore, nodeResult, ok } from "./define";
import {
    editable,
    type Failure,
    isFailure,
    newId,
    parentOf,
    refuse,
    unknownCombinator,
    unplaceable,
} from "./rules";

const placement = () =>
    obj({ groupId: id(), index: index() }, ["groupId", "index"]);

/** A node that may be edited, with its parent: the root group, which has none, is refused. */
function child(
    core: ModelCore,
    nodeId: string,
): { node: QueryNode; parent: Group } | Failure {
    const node = editable(core, nodeId);
    if (isFailure(node)) return node;
    const parent = parentOf(core, nodeId);
    return parent ? { node, parent } : refuse("the root group stays");
}

/**
 * Moves a node to a placement (its index once placed): never into its own subtree, never into a
 * disabled group, never past `maxLevels`.
 */
function moveTo(
    core: ModelCore,
    node: QueryNode,
    { groupId, index }: Placement,
) {
    const refused =
        groupId === node.id ||
        ancestorIds(core.store, groupId).includes(node.id)
            ? refuse("a node cannot move into itself", "/to")
            : unplaceable(core, node, groupId);
    if (refused) return refused;
    detach(core.store, node.id, true);
    insert(core.store, groupId, index, node, true);
    return ok({ id: node.id });
}

/** A copy of a subtree with fresh ids. */
const copyOf = (core: ModelCore, node: QueryNode): QueryNode =>
    withFields(node, {
        id: core.createId(),
        ...(node.type === "group" && {
            rules: Object.freeze(node.rules.map((each) => copyOf(core, each))),
        }),
    });

export const nodeRemove = defineCommand({
    name: "node.remove",
    payloadSchema: obj({ nodeId: id() }, ["nodeId"]),
    resultSchema: nodeResult,
    reduce({ nodeId }, core) {
        const found = child(core, nodeId);
        if (isFailure(found)) return found;
        detach(core.store, nodeId);
        return ok({ id: nodeId });
    },
});

export const nodeMove = defineCommand({
    name: "node.move",
    payloadSchema: obj({ nodeId: id(), to: placement() }, ["nodeId", "to"]),
    resultSchema: nodeResult,
    reduce({ nodeId, to }, core) {
        const found = child(core, nodeId);
        return isFailure(found) ? found : moveTo(core, found.node, to);
    },
});

export const nodeClone = defineCommand({
    name: "node.clone",
    payloadSchema: obj({ nodeId: id(), to: placement() }, ["nodeId"]),
    resultSchema: nodeResult,
    reduce({ nodeId, to }, core) {
        const found = child(core, nodeId);
        if (isFailure(found)) return found;
        const { node, parent } = found;
        const place = to ?? {
            groupId: parent.id,
            index: parent.rules.indexOf(node) + 1,
        };
        const refused = unplaceable(core, node, place.groupId);
        if (refused) return refused;
        const copy = copyOf(core, node);
        insert(core.store, place.groupId, place.index, copy);
        return ok({ id: copy.id });
    },
});

export const nodeGroup = defineCommand({
    name: "node.group",
    payloadSchema: obj({ nodeId: id(), id: id(), combinator: id() }, [
        "nodeId",
    ]),
    resultSchema: nodeResult,
    reduce(payload, core) {
        const found = child(core, payload.nodeId);
        if (isFailure(found)) return found;
        const { node, parent } = found;
        const groupId = newId(core, payload.id);
        if (isFailure(groupId)) return groupId;
        const group: Group = Object.freeze({
            type: "group",
            id: groupId,
            combinator: payload.combinator ?? parent.combinator,
            rules: Object.freeze([node]),
        });
        const refused =
            unplaceable(core, group, parent.id) ??
            unknownCombinator(core, group.combinator);
        if (refused) return refused;
        const at = parent.rules.indexOf(node);
        detach(core.store, node.id);
        insert(core.store, parent.id, at, group);
        return ok({ id: groupId });
    },
});

export const nodeShift = defineCommand({
    name: "node.shift",
    payloadSchema: obj({ nodeId: id(), direction: oneOf("up", "down") }, [
        "nodeId",
        "direction",
    ]),
    resultSchema: nodeResult,
    reduce({ nodeId, direction }, core) {
        const found = child(core, nodeId);
        if (isFailure(found)) return found;
        const { node, parent } = found;
        const down = direction === "down";
        const next = parent.rules.indexOf(node) + (down ? 1 : -1);
        if (next >= 0 && next < parent.rules.length) {
            return moveTo(core, node, { groupId: parent.id, index: next });
        }
        const outer = parentOf(core, parent.id);
        return outer
            ? moveTo(core, node, {
                  groupId: outer.id,
                  index: outer.rules.indexOf(parent) + (down ? 1 : 0),
              })
            : refuse(`"${nodeId}" cannot shift ${direction}`);
    },
});

/** A command that sets one flag of a node: `disabled` (refused only under a disabled ancestor) or `muted`. */
function flagCommand<
    C extends "node.set-disabled" | "node.set-muted",
    F extends "disabled" | "muted",
>(name: C, flag: F) {
    return defineCommand({
        name,
        payloadSchema: obj(
            { nodeId: id(), [flag]: bool() } as {
                readonly nodeId: ReturnType<typeof id>;
            } & { readonly [K in F]: ReturnType<typeof bool> },
            ["nodeId", flag] as ["nodeId", F],
        ),
        resultSchema: nodeResult,
        reduce(payload, core) {
            const node = editable(
                core,
                payload.nodeId,
                undefined,
                flag === "disabled",
            );
            if (isFailure(node)) return node;
            const value = (payload as Record<string, unknown>)[flag];
            replace(
                core.store,
                withFields(node, { [flag]: value || undefined }),
            );
            return ok({ id: node.id });
        },
    });
}

export const nodeSetDisabled = flagCommand("node.set-disabled", "disabled");

export const nodeSetMuted = flagCommand("node.set-muted", "muted");
