// Datatype inference (D2): what a field allows when its config leaves it out (its operators, its
// default value, its editor, the fields it compares with), resolved once when the model is made.
import type { ValueSource } from "../document/query-types";
import { builtInArity } from "../document/split-values";
import type { JsonValue } from "../schema/json-schema";
import type {
    Arity,
    Datatype,
    FieldConfig,
    FieldOption,
    FieldOptionGroup,
    QueryBuilderOptions,
} from "./config-types";
import { DATATYPE_OPERATORS } from "./operators";

/** The control an app renders for a value. */
export type ValueEditor =
    | "none"
    | "text"
    | "number"
    | "date"
    | "checkbox"
    | "select"
    | "multiselect";

/** A field with every inferred default filled in. */
export interface ResolvedField {
    readonly config: FieldConfig;
    readonly datatype: Datatype;
    readonly operators: readonly string[];
    readonly valueSources: readonly ValueSource[];
    /** the fields a `field` value source may name, as options (`{ value: name }`) */
    readonly comparableFields: readonly FieldOption[];
}

/** The configuration as the model reads it. */
export interface ResolvedConfig {
    readonly fields: ReadonlyMap<string, ResolvedField>;
    readonly fieldNames: readonly string[];
    readonly combinators: readonly string[];
    readonly arities: ReadonlyMap<string, Arity>;
}

/** Every option of a field's values, option groups flattened (an empty group gives none). */
export function optionsOf(
    values: readonly (FieldOption | FieldOptionGroup)[] = [],
): FieldOption[] {
    return values.flatMap((entry): readonly FieldOption[] =>
        "options" in entry
            ? (entry as FieldOptionGroup).options
            : [entry as FieldOption],
    );
}

/** Resolves the model's options into the configuration it reads. */
export function resolveConfig(options: QueryBuilderOptions): ResolvedConfig {
    const fields = new Map<string, ResolvedField>();
    const datatypeOf = (field: FieldConfig): Datatype =>
        field.datatype ?? (field.values ? "select" : "text");
    for (const config of options.fields) {
        const datatype = datatypeOf(config);
        fields.set(config.name, {
            config,
            datatype,
            operators:
                config.operators ?? DATATYPE_OPERATORS[datatype].split(" "),
            valueSources: config.valueSources ?? ["value"],
            comparableFields: (
                config.comparableFields ??
                options.fields
                    .filter(
                        (other) =>
                            other !== config && datatypeOf(other) === datatype,
                    )
                    .map((other) => other.name)
            ).map((name) => ({ value: name })),
        });
    }
    return {
        fields,
        fieldNames: [...fields.keys()],
        combinators: options.combinators ?? ["and", "or"],
        arities: new Map(
            (options.operators ?? []).map((operator) => [
                operator.name,
                operator.arity ?? builtInArity(operator.name),
            ]),
        ),
    };
}

/** How many values an operator takes (the app's definition first). */
export function arityOf(config: ResolvedConfig, operator: string): Arity {
    return config.arities.get(operator) ?? builtInArity(operator);
}

/**
 * The value a rule starts with for a field, an operator and a value source: none for a null check,
 * an empty list for `in`, two bounds for `between`, else the field's default (or its datatype's:
 * `0`, `false`, a select's first option, `""`), or for a `field` source its first comparable field.
 */
export function defaultValueOf(
    config: ResolvedConfig,
    field: ResolvedField,
    operator: string,
    source?: ValueSource,
): JsonValue {
    const arity = arityOf(config, operator);
    const { defaultValue, values } = field.config;
    const value =
        source === "field"
            ? (field.comparableFields[0]?.value ?? "")
            : defaultValue !== undefined
              ? defaultValue
              : field.datatype === "select"
                ? (optionsOf(values)[0]?.value ?? "")
                : (({ number: 0, boolean: false } as Record<string, JsonValue>)[
                      field.datatype
                  ] ?? "");
    return arity === 0
        ? null
        : arity === "n"
          ? []
          : arity === 2
            ? [value, value]
            : value;
}

/** The control an app renders for a value of a datatype under an operator's arity. */
export function editorOf(datatype: Datatype, arity: Arity): ValueEditor {
    if (arity === 0) return "none";
    switch (datatype) {
        case "select":
            return arity === "n" ? "multiselect" : "select";
        case "boolean":
            return "checkbox";
        default:
            return datatype;
    }
}
