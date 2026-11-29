import {
    createQueryBuilderModel,
    type QueryBuilderModel,
    QueryBuilderValidationError,
    type QueryNodeJson,
} from "@fragiola/query-builder-angular";
import { parseSql } from "@fragiola/query-builder-angular/parse/sql";
import { FIELDS } from "../_kit/fields";

export const OPTIONS = { fields: FIELDS };

export const SAMPLE = "age > 30 AND (plan = 'pro' OR plan = 'team')";

/** What a load gives: the new model, or the issues that kept the old one. */
export interface Outcome {
    readonly model?: QueryBuilderModel;
    /** what was loaded, in words */
    readonly loaded?: string;
    readonly issues: readonly {
        readonly message: string;
        /** an offset in the text, or a path in the document */
        readonly at?: number | string;
    }[];
}

/**
 * Parses a clause and loads it. The parser knows SQL, not the app's fields: a column the app has
 * no field for is the app's issue to report, and a document the model refuses
 * (`QueryBuilderValidationError`) is reported the same way.
 */
export function loadSql(text: string): Outcome {
    const { query, issues } = parseSql(text);
    if (!query) return { issues };
    const unknown = [...new Set(fieldsOf(query.query))].filter(
        (name) => !FIELDS.some((field) => field.name === name),
    );
    if (unknown.length > 0) {
        return {
            issues: unknown.map((name) => ({
                message: `no field "${name}"`,
                at: text.indexOf(name),
            })),
        };
    }
    try {
        const rules = fieldsOf(query.query).length;
        return {
            model: createQueryBuilderModel(query, OPTIONS),
            loaded: `${rules} ${rules === 1 ? "rule" : "rules"}`,
            issues,
        };
    } catch (error) {
        if (!(error instanceof QueryBuilderValidationError)) throw error;
        return {
            issues: error.issues.map((issue) => ({
                message: issue.message,
                at: issue.path,
            })),
        };
    }
}

/** The fields a parsed node names: each rule's, and the other field of a field comparison. */
function fieldsOf(node: QueryNodeJson): string[] {
    if (node.type === "group") return node.rules.flatMap(fieldsOf);
    return node.valueSource === "field" && typeof node.value === "string"
        ? [node.field, node.value]
        : [node.field];
}
