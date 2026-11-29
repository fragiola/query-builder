// The one validator of the package: the document's nodes and every command payload are checked
// against their JSON Schemas by it, so a schema is never written twice (as a schema and as
// hand-written checks). It knows the keywords the package's schemas use; nesting (a group's rules)
// is the document walk's (`load-query.ts`), so it follows no `$ref`.
import type { JsonSchema, ValidationIssue } from "./json-schema";

const typeOf = (value: unknown): string =>
    value === null
        ? "null"
        : Array.isArray(value)
          ? "array"
          : Number.isInteger(value)
            ? "integer"
            : typeof value;

/**
 * The issues of `value` against `schema` (none when it is valid), each at its JSON path. A child's
 * path is `path` and its `key`, joined only when it is needed (an issue, or a child of its own),
 * so a valid document builds no path strings.
 */
export function validateSchema(
    value: unknown,
    s: JsonSchema,
    path = "",
    issues: ValidationIssue[] = [],
    key?: string | number,
): ValidationIssue[] {
    const at = key === undefined ? () => path : () => `${path}/${key}`;
    const add = (message: string, name?: string) => {
        issues.push({ path: name ? `${at()}/${name}` : at(), message });
    };
    const type = typeOf(value);
    if (s.enum && !s.enum.includes(value as never)) {
        add(`must be one of ${JSON.stringify(s.enum)}`);
    } else if (
        s.type &&
        type !== s.type &&
        !(s.type === "number" && type === "integer")
    ) {
        add(`must be a${/^[aeio]/.test(s.type) ? "n" : ""} ${s.type}`);
    } else if (typeof value === "string" && value.length < (s.minLength ?? 0)) {
        add("must not be empty");
    } else if (typeof value === "number" && value < (s.minimum ?? -Infinity)) {
        add(`must be ${s.minimum} or more`);
    } else if (type === "array" && s.items) {
        const here = at();
        (value as unknown[]).forEach((item, i) => {
            validateSchema(item, s.items as JsonSchema, here, issues, i);
        });
    } else if (type === "object" && s.properties) {
        const record = value as Record<string, unknown>;
        for (const name of s.required ?? []) {
            if (record[name] === undefined) add("is required", name);
        }
        for (const name in record) {
            const property = s.properties[name];
            if (!property) {
                if (s.additionalProperties === false)
                    add("is not allowed", name);
            } else if (record[name] !== undefined) {
                validateSchema(record[name], property, at(), issues, name);
            }
        }
    }
    return issues;
}
