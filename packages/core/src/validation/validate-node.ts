// Validation as data (D4): each node's result, from the configuration (a field and operator it
// knows, a value that fits) and the app's validators, memoised by the node's identity. An edit
// copies only the path to the root, so only the touched node and its ancestors are validated again.

import type { ModelCore } from "../commands/define";
import { valueProblem } from "../commands/values";
import type { ValidationOutcome } from "../config/config-types";
import type { QueryNode } from "../document/query-types";
import type { JsonValue } from "../schema/json-schema";
import { freeze } from "../state/store";

/** A node's validation: whether it is valid, and why not (the core's codes and the app's reasons). */
export interface NodeValidation {
    readonly valid: boolean;
    readonly reasons: readonly JsonValue[];
}

/** Validates one node (its own fields, not its children's), memoised in `cache`. */
export function validateNode(
    model: ModelCore,
    node: QueryNode,
    cache: WeakMap<QueryNode, NodeValidation>,
): NodeValidation {
    let result = cache.get(node);
    if (result) return result;
    const reasons: JsonValue[] = [];
    let valid = true;
    // a validator's `false`, or `{ valid: false }`, makes the node invalid; its reasons are kept
    const add = (outcome: ValidationOutcome | undefined) => {
        if (outcome === false) valid = false;
        else if (typeof outcome === "object") {
            valid &&= outcome.valid;
            reasons.push(...(outcome.reasons ?? []));
        }
    };
    const core = (reason: string) => {
        valid = false;
        reasons.push(reason);
    };
    if (node.type === "rule") {
        const field = model.config.fields.get(node.field);
        if (!field) core("unknown-field");
        else {
            if (!field.operators.includes(node.operator)) {
                core("unknown-operator");
            } else if (valueProblem(model, node.operator, node.value)) {
                core("invalid-value");
            }
            add(field.config.validator?.(node));
        }
    } else if (!model.config.combinators.includes(node.combinator)) {
        core("unknown-combinator");
    }
    add(model.options.validator?.(node));
    result = freeze({ valid, reasons: freeze(reasons) });
    cache.set(node, result);
    return result;
}
