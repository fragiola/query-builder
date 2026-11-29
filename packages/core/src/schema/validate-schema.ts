// The one validator of the package: the document and every command payload are checked against
// their JSON Schemas by it, so a schema is never written twice (as a schema and as hand-written
// checks). It knows the keywords of `JsonSchema` and follows `$ref`s into the root's `$defs`.
import type { JsonSchema, ValidationIssue } from "./json-schema";

const typeOf = (value: unknown): string =>
    value === null
        ? "null"
        : Array.isArray(value)
          ? "array"
          : Number.isInteger(value)
            ? "integer"
            : typeof value;

const pathOf = (path: string, key?: string | number) =>
    key === undefined ? path : `${path}/${key}`;

function failed(
    issues: ValidationIssue[],
    path: string,
    key: string | number | undefined,
    message: string,
) {
    issues.push({ path: pathOf(path, key), message });
    return issues;
}

/**
 * The issues of `value` against `schema` (none when it is valid), each at its JSON path. A child's
 * path is `path` and its `key`, joined only when it is needed (an issue, or a child of its own),
 * so a valid document builds no path strings.
 */
export function validateSchema(
    value: unknown,
    schema: JsonSchema,
    path = "",
    root: JsonSchema | undefined = schema,
    issues: ValidationIssue[] = [],
    key?: string | number,
): ValidationIssue[] {
    const s = schema.$ref
        ? (root?.$defs?.[schema.$ref.slice(8)] ?? {})
        : schema;
    const type = typeOf(value);
    if (s.anyOf) {
        // valid when one option is; otherwise the closest option's issues (a node's own shape)
        const found = s.anyOf
            .map((option) =>
                validateSchema(value, option, pathOf(path, key), root),
            )
            .sort((a, b) => a.length - b.length)[0];
        if (found) issues.push(...found);
        return issues;
    }
    if (s.enum && !s.enum.includes(value as never)) {
        return failed(
            issues,
            path,
            key,
            `must be one of ${JSON.stringify(s.enum)}`,
        );
    }
    if (
        s.type &&
        type !== s.type &&
        !(s.type === "number" && type === "integer")
    ) {
        return failed(
            issues,
            path,
            key,
            `must be a${/^[aeio]/.test(s.type) ? "n" : ""} ${s.type}`,
        );
    }
    if (typeof value === "string" && value.length < (s.minLength ?? 0)) {
        return failed(issues, path, key, "must not be empty");
    }
    if (typeof value === "number" && value < (s.minimum ?? -Infinity)) {
        return failed(issues, path, key, `must be ${s.minimum} or more`);
    }
    if (type === "array" && s.items) {
        const here = pathOf(path, key);
        (value as unknown[]).forEach((item, i) => {
            validateSchema(item, s.items as JsonSchema, here, root, issues, i);
        });
    }
    if (type === "object" && s.properties) {
        const record = value as Record<string, unknown>;
        let here: string | undefined;
        for (const name of s.required ?? []) {
            if (record[name] === undefined) {
                here ??= pathOf(path, key);
                issues.push({
                    path: `${here}/${name}`,
                    message: "is required",
                });
            }
        }
        for (const name in record) {
            const property = s.properties[name];
            if (property) {
                if (record[name] !== undefined) {
                    here ??= pathOf(path, key);
                    validateSchema(
                        record[name],
                        property,
                        here,
                        root,
                        issues,
                        name,
                    );
                }
            } else if (s.additionalProperties === false) {
                here ??= pathOf(path, key);
                issues.push({
                    path: `${here}/${name}`,
                    message: "is not allowed",
                });
            }
        }
    }
    return issues;
}
