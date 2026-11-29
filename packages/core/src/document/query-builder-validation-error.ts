import type { ValidationIssue } from "../schema/json-schema";

/** Thrown by `createQueryBuilderModel` on an invalid document: every issue, each at its JSON path. */
export class QueryBuilderValidationError extends Error {
    readonly issues: readonly ValidationIssue[];

    constructor(issues: readonly ValidationIssue[]) {
        const [first] = issues;
        super(`Invalid query document: ${first?.path} ${first?.message}`);
        this.name = "QueryBuilderValidationError";
        this.issues = issues;
    }
}
