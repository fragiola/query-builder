import type { QueryBuilderOptions } from "../config/config-types";
import type { ValidationIssue } from "../schema/json-schema";
import { loadQuery } from "./load-query";

/**
 * The issues of a document (none when it is valid), each at its JSON path: its shape (the
 * document's JSON Schema), duplicate ids and, given the model's options, unknown combinators.
 */
export function validateQuery(
    json: unknown,
    options?: Pick<QueryBuilderOptions, "combinators">,
): readonly ValidationIssue[] {
    return loadQuery(json, {
        combinators: options?.combinators ?? ["and", "or"],
        createId: () => "",
    }).issues;
}
