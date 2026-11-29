// The JSON Schema of the document (D1), built from the compact builders. Groups nest through
// `$defs`; the validator follows the references.
import { arr, bool, id, json, obj, oneOf } from "../schema/schema-builders";

/** The flags every node may carry. */
const flags = () => ({ disabled: bool(), muted: bool() });

/** A rule of the document. */
export const ruleSchema = obj(
    {
        type: oneOf("rule"),
        id: id(),
        field: id(),
        operator: id(),
        value: json(),
        valueSource: oneOf("value", "field"),
        ...flags(),
    },
    ["type", "field", "operator", "value"],
);

/** A group of the document, its rules by reference (`#/$defs/node`). */
export const groupSchema = obj(
    {
        type: oneOf("group"),
        id: id(),
        combinator: id(),
        not: bool(),
        ...flags(),
        rules: arr({ $ref: "#/$defs/node" }),
    },
    ["type", "combinator", "rules"],
);

/** The document's JSON Schema (`{ version: 1, query }`). */
export const querySchema = {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    ...obj({ version: oneOf(1), query: { $ref: "#/$defs/group" } }, [
        "version",
        "query",
    ]),
    $defs: {
        group: groupSchema,
        node: { anyOf: [{ $ref: "#/$defs/group" }, ruleSchema] },
    },
} as const;
