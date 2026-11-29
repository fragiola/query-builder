// The query document (D1): `{ version: 1, query }`, a root group of rules and groups. Plain,
// frozen, JSON-shaped data; a node is told apart by its `type`.
import type { JsonValue } from "../schema/json-schema";

/**
 * The app's registry of names (`createQueryBuilderModel<Types>`): its field names, operators and
 * combinators narrow the document, the payloads and the controls. Every name is a string by
 * default.
 */
export interface QueryBuilderTypes {
    readonly field: string;
    readonly operator: string;
    readonly combinator: string;
}

/** Where a rule's value comes from: a value, or another field (`value` is its name). */
export type ValueSource = "value" | "field";

/** A rule: a field compared by an operator with a value. */
export interface Rule<T extends QueryBuilderTypes = QueryBuilderTypes> {
    readonly type: "rule";
    readonly id: string;
    readonly field: T["field"];
    readonly operator: T["operator"];
    /** an array for `between`, `notBetween` (two bounds), `in` and `notIn`; null with no value */
    readonly value: JsonValue;
    readonly valueSource?: ValueSource;
    readonly disabled?: boolean;
    readonly muted?: boolean;
}

/** A group: rules and groups joined by a combinator, negated by `not`. */
export interface Group<T extends QueryBuilderTypes = QueryBuilderTypes> {
    readonly type: "group";
    readonly id: string;
    readonly combinator: T["combinator"];
    readonly not?: boolean;
    readonly disabled?: boolean;
    readonly muted?: boolean;
    readonly rules: readonly QueryNode<T>[];
}

/** A node of the query: a rule or a group. */
export type QueryNode<T extends QueryBuilderTypes = QueryBuilderTypes> =
    | Rule<T>
    | Group<T>;

/** The document, as the model writes it (`get("query-json")`). */
export interface QueryDocument<
    T extends QueryBuilderTypes = QueryBuilderTypes,
> {
    readonly version: 1;
    readonly query: Group<T>;
}

/** A node as a document may give it: its `id` may be missing (generated at load). */
export type QueryNodeJson<T extends QueryBuilderTypes = QueryBuilderTypes> =
    | (Omit<Rule<T>, "id"> & { readonly id?: string })
    | (Omit<Group<T>, "id" | "rules"> & {
          readonly id?: string;
          readonly rules: readonly QueryNodeJson<T>[];
      });

/** The document as a model loads it: ids may be missing. */
export interface QueryDocumentJson<
    T extends QueryBuilderTypes = QueryBuilderTypes,
> {
    readonly version: 1;
    readonly query: QueryNodeJson<T> & { readonly type: "group" };
}
