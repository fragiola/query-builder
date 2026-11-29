// Every command of the core, in the order `get("commands")` lists them.
import { batch } from "./batch";
import type { CommandDefinition } from "./define";
import {
    groupAdd,
    groupSetCombinator,
    groupSetNot,
    groupUngroup,
} from "./group";
import {
    nodeClone,
    nodeGroup,
    nodeMove,
    nodeRemove,
    nodeSetDisabled,
    nodeSetMuted,
    nodeShift,
} from "./node";
import {
    ruleAdd,
    ruleSetField,
    ruleSetOperator,
    ruleSetValue,
    ruleSetValueSource,
} from "./rule";

/** The core's commands. */
export const CATALOGUE = [
    ruleAdd,
    groupAdd,
    ruleSetField,
    ruleSetOperator,
    ruleSetValue,
    ruleSetValueSource,
    groupSetCombinator,
    groupSetNot,
    nodeRemove,
    nodeMove,
    nodeClone,
    nodeGroup,
    groupUngroup,
    nodeShift,
    nodeSetDisabled,
    nodeSetMuted,
    batch,
] as unknown as readonly CommandDefinition[];
