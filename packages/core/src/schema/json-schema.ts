// The subset of JSON Schema (2020-12) the query builder's schemas use and its validator checks.

/** A JSON value. */
export type JsonValue =
    | string
    | number
    | boolean
    | null
    | readonly JsonValue[]
    | { readonly [key: string]: JsonValue };

/** The JSON Schema types the validator knows. */
export type JsonSchemaType =
    | "object"
    | "array"
    | "string"
    | "number"
    | "integer"
    | "boolean"
    | "null";

/** A JSON Schema of the subset (other keywords may be present; they are ignored). */
export interface JsonSchema {
    readonly $schema?: string;
    readonly $ref?: string;
    readonly $defs?: { readonly [name: string]: JsonSchema };
    readonly description?: string;
    readonly type?: JsonSchemaType;
    readonly properties?: { readonly [name: string]: JsonSchema };
    readonly required?: readonly string[];
    /** `false` forbids other keys */
    readonly additionalProperties?: boolean;
    readonly enum?: readonly JsonValue[];
    readonly items?: JsonSchema;
    readonly anyOf?: readonly JsonSchema[];
    readonly minLength?: number;
    readonly minimum?: number;
}

/** A problem found in a JSON value, at its JSON path (`/query/rules/0/field`). */
export interface ValidationIssue {
    readonly path: string;
    readonly message: string;
}
