// The model's configuration (D2): fields, operators and combinators. It is options, never document:
// what the app gives here (labels, validators) never enters the JSON.
import type {
    QueryBuilderTypes,
    QueryNode,
    Rule,
    ValueSource,
} from "../document/query-types";
import type { JsonValue } from "../schema/json-schema";

/** What a field holds: it decides the operators, the default value and the editor. */
export type Datatype = "text" | "number" | "boolean" | "date" | "select";

/** How many values an operator takes: none, one, two bounds or a list. */
export type Arity = 0 | 1 | 2 | "n";

/** An option of a `select` field (or of a list): its value, and whatever the app renders. */
export interface FieldOption {
    readonly value: string | number | boolean;
    readonly [key: string]: unknown;
}

/** Options grouped under the app's heading. */
export interface FieldOptionGroup {
    readonly options: readonly FieldOption[];
    readonly [key: string]: unknown;
}

/** What a validator says: valid or not, and why (the app's reasons, as data). */
export type ValidationOutcome =
    | boolean
    | { readonly valid: boolean; readonly reasons?: readonly JsonValue[] };

/** A field of the query, with whatever the app renders (a label) beside it. */
export interface FieldConfig<T extends QueryBuilderTypes = QueryBuilderTypes> {
    readonly name: T["field"];
    readonly datatype?: Datatype;
    /** the operators it allows (default: the datatype's) */
    readonly operators?: readonly T["operator"][];
    /** the options of a `select` field, option groups allowed */
    readonly values?: readonly (FieldOption | FieldOptionGroup)[];
    /** where its value may come from (default: `["value"]`) */
    readonly valueSources?: readonly ValueSource[];
    /** the fields a `field` value source may name (default: the fields of its datatype) */
    readonly comparableFields?: readonly T["field"][];
    /** the value of a new rule on it (default: the datatype's) */
    readonly defaultValue?: JsonValue;
    /** checks a rule on it */
    readonly validator?: (rule: Rule<T>) => ValidationOutcome;
    readonly [key: string]: unknown;
}

/** An operator the app adds or redefines: its name and how many values it takes. */
export interface OperatorConfig<
    T extends QueryBuilderTypes = QueryBuilderTypes,
> {
    readonly name: T["operator"];
    readonly arity?: Arity;
    readonly [key: string]: unknown;
}

/** The options of `createQueryBuilderModel`. */
export interface QueryBuilderOptions<
    T extends QueryBuilderTypes = QueryBuilderTypes,
> {
    readonly fields: readonly FieldConfig<T>[];
    /** operators added to (or redefining) the built-in ones */
    readonly operators?: readonly OperatorConfig<T>[];
    /** the combinators a group may use (default: `["and", "or"]`) */
    readonly combinators?: readonly T["combinator"][];
    /** the most levels of groups, the root's included (default: no limit) */
    readonly maxLevels?: number;
    /** checks every node (rules and groups), after its field's validator */
    readonly validator?: (node: QueryNode<T>) => ValidationOutcome;
    /** makes the id of a new node (default: a counter, unique in the model) */
    readonly createId?: () => string;
}
