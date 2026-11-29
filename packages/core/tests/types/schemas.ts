// Type fixtures (compiled by `pnpm typecheck`, never run): each command's JSON Schema, read back as
// a type with FromSchema, is the command's payload type (and result type), and the document's
// rule and group schemas are `Rule` and `Group` (a group's `rules` checked by the walk). A schema
// that drifts from its type fails the typecheck. Shaped like Calendar's (fragiola/calendar,
// packages/core/tests/types/schemas.ts), same author and licence.
import type { batch } from "../../src/commands/batch";
import type {
    CommandName,
    PayloadOf,
    ResultOf,
} from "../../src/commands/command-types";
import type {
    groupAdd,
    groupSetCombinator,
    groupSetNot,
    groupUngroup,
} from "../../src/commands/group";
import type {
    nodeClone,
    nodeGroup,
    nodeMove,
    nodeRemove,
    nodeSetDisabled,
    nodeSetMuted,
    nodeShift,
} from "../../src/commands/node";
import type {
    ruleAdd,
    ruleSetField,
    ruleSetOperator,
    ruleSetValue,
    ruleSetValueSource,
} from "../../src/commands/rule";
import type { groupSchema, ruleSchema } from "../../src/document/query-schema";
import type { Group, Rule } from "../../src/document/query-types";
import type { FromSchema } from "../../src/schema/from-schema";

/** Mutually assignable, with the same keys. */
type Same<A, B> = [A] extends [B]
    ? [B] extends [A]
        ? [keyof A] extends [keyof B]
            ? [keyof B] extends [keyof A]
                ? true
                : false
            : false
        : false
    : false;

/** Readonly removed at the first level: the schemas' types are mutable. */
type Mutable<T> = { -readonly [K in keyof T]: T[K] };

type Check<
    C extends CommandName,
    D extends { payloadSchema: unknown; resultSchema: unknown },
> = [
    Same<FromSchema<D["payloadSchema"]>, PayloadOf<C>>,
    Same<FromSchema<D["resultSchema"]>, ResultOf<C>>,
];

/** Compiles only when every entry is `[true, true]`. */
export type SchemasMatchTypes = [
    Check<"rule.add", typeof ruleAdd>,
    Check<"group.add", typeof groupAdd>,
    Check<"rule.set-field", typeof ruleSetField>,
    Check<"rule.set-operator", typeof ruleSetOperator>,
    Check<"rule.set-value", typeof ruleSetValue>,
    Check<"rule.set-value-source", typeof ruleSetValueSource>,
    Check<"group.set-combinator", typeof groupSetCombinator>,
    Check<"group.set-not", typeof groupSetNot>,
    Check<"node.remove", typeof nodeRemove>,
    Check<"node.move", typeof nodeMove>,
    Check<"node.clone", typeof nodeClone>,
    Check<"node.group", typeof nodeGroup>,
    Check<"group.ungroup", typeof groupUngroup>,
    Check<"node.shift", typeof nodeShift>,
    Check<"node.set-disabled", typeof nodeSetDisabled>,
    Check<"node.set-muted", typeof nodeSetMuted>,
    Check<"batch", typeof batch>,
] extends [true, true][]
    ? true
    : never;

export const schemasMatchTypes: SchemasMatchTypes = true;

/** The document's rule and group: the group's `rules` excepted (a `$ref` FromSchema does not follow). */
export type DocumentMatchesTypes = [
    Same<
        FromSchema<typeof ruleSchema>,
        Mutable<Omit<Rule, "id">> & { id?: string }
    >,
    Same<
        Omit<FromSchema<typeof groupSchema>, "rules">,
        Mutable<Omit<Group, "id" | "rules">> & { id?: string }
    >,
] extends [true, true]
    ? true
    : never;

export const documentMatchesTypes: DocumentMatchesTypes = true;
