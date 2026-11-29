// SQL (D6, D7): a WHERE clause from the document, parameterized by default (a placeholder per value,
// in the dialect's style), its identifiers quoted per dialect, only the configured fields written.
// `inline: true` writes the values as escaped literals instead (a quote doubled; a backslash doubled
// in MySQL, which reads it as an escape; PostgreSQL is assumed on `standard_conforming_strings`,
// its default). `LIKE` patterns escape their wildcards with `!` (`ESCAPE '!'`), the same in every
// dialect.
import type { FieldConfig } from "../../config/config-types";
import type { Group, QueryDocument } from "../../document/query-types";
import type { JsonValue } from "../../schema/json-schema";
import {
    bounds,
    type FormatOptions,
    listOf,
    type Skipped,
    walk,
} from "../shared/walk";

/** The SQL dialects: how identifiers are quoted, values written and placeholders spelled. */
export type SqlDialect = "ansi" | "postgres" | "mysql" | "sqlite" | "mssql";

/** A placeholder style: `?`, numbered `$1`, SQL Server's `@p1`, or named `:p1`. */
export type SqlPlaceholder = "?" | "$1" | "@p1" | ":p1";

/** The options of `formatSql`. */
export interface FormatSqlOptions extends FormatOptions {
    /** the fields: only these are written (required: no other identifier reaches the SQL) */
    readonly fields: readonly FieldConfig[];
    /** default `ansi` */
    readonly dialect?: SqlDialect;
    /** values as escaped literals instead of parameters (default false) */
    readonly inline?: boolean;
    /** default: `$1` for postgres, `@p1` for mssql, `?` otherwise */
    readonly placeholder?: SqlPlaceholder;
    /** keep a `between`'s numeric bounds as written (default: sorted ascending) */
    readonly preserveOrder?: boolean;
}

/** A WHERE clause, its parameters in order (`:p1` is `params[0]`), and the nodes left out. */
export interface FormatSqlResult {
    readonly sql: string;
    readonly params: JsonValue[];
    readonly skipped: Skipped[];
}

const COMPARISONS: Readonly<Record<string, string>> = Object.assign(
    Object.create(null),
    {
        "=": "=",
        "!=": "<>",
        "<": "<",
        "<=": "<=",
        ">": ">",
        ">=": ">=",
    },
);

// lookups by an operator name are null-prototype tables: `toString` is no operator

/** The `LIKE` operators: the pattern's wildcards before and after the value, and whether negated. */
const LIKES: Readonly<Record<string, readonly [string, string, boolean]>> =
    Object.assign(Object.create(null), {
        contains: ["%", "%", false],
        notContains: ["%", "%", true],
        startsWith: ["", "%", false],
        notStartsWith: ["", "%", true],
        endsWith: ["%", "", false],
        notEndsWith: ["%", "", true],
    });

/** Writes a query as a SQL WHERE clause. */
export function formatSql(
    query: QueryDocument | Group,
    options: FormatSqlOptions,
): FormatSqlResult {
    const dialect = options.dialect ?? "ansi";
    const [open = "", close = ""] =
        dialect === "mysql" ? "``" : dialect === "mssql" ? "[]" : '""';
    const placeholder =
        options.placeholder ??
        (dialect === "postgres" ? "$1" : dialect === "mssql" ? "@p1" : "?");
    /**
     * A written part: its text, with a NUL where each of its parameters goes, those parameters,
     * and whether it joins several parts (parenthesized when it sits among others).
     */
    type Part = {
        readonly sql: string;
        readonly params: readonly JsonValue[];
        readonly compound?: boolean;
    };
    const id = (name: string) =>
        `${open}${name.replaceAll(close, close + close)}${close}`;
    /** A value as a literal, or undefined when it has none (an object, a non-finite number). */
    const literal = (value: JsonValue): string | undefined => {
        if (value === null) return "NULL";
        if (typeof value === "boolean") {
            return dialect === "mssql"
                ? value
                    ? "1"
                    : "0"
                : value
                  ? "TRUE"
                  : "FALSE";
        }
        if (typeof value === "number")
            return Number.isFinite(value) ? String(value) : undefined;
        // a NUL is where a parameter goes: no inline literal may hold one
        if (
            typeof value !== "string" ||
            (options.inline && value.includes("\0"))
        ) {
            return undefined;
        }
        // MySQL reads a backslash in a string as an escape: it is doubled there
        const text =
            dialect === "mysql" ? value.replaceAll("\\", "\\\\") : value;
        return `'${text.replaceAll("'", "''")}'`;
    };
    const { result, skipped } = walk<Part>(
        query,
        options,
        ({ rule, value, other }) => {
            const params: JsonValue[] = [];
            /** A value as a parameter's NUL (or, inline, a literal). */
            const written = (each: JsonValue): string | undefined => {
                const text = literal(each);
                if (text === undefined || options.inline) return text;
                params.push(each);
                return "\0";
            };
            // a NUL is where a parameter goes: no identifier may hold one
            if (`${rule.field}${other ?? ""}`.includes("\0")) return undefined;
            const field = id(rule.field);
            const side = (each: JsonValue) =>
                other === undefined ? written(each) : id(String(each));
            const op = rule.operator;
            const not = /^not/.test(op) ? "NOT " : "";
            let sql: string | undefined;
            const like = LIKES[op];
            if (COMPARISONS[op]) {
                const right = Array.isArray(value) ? undefined : side(value);
                sql = right && `${field} ${COMPARISONS[op]} ${right}`;
            } else if (like) {
                const pattern =
                    other === undefined &&
                    (typeof value === "string" || typeof value === "number")
                        ? written(
                              `${like[0]}${String(value).replace(/[!%_[]/g, "!$&")}${like[1]}`,
                          )
                        : undefined;
                sql =
                    pattern &&
                    `${field} ${like[2] ? "NOT " : ""}LIKE ${pattern} ESCAPE '!'`;
            } else if (op === "in" || op === "notIn") {
                const list = listOf(value)?.map(side);
                sql =
                    list && !list.includes(undefined)
                        ? list.length
                            ? `${field} ${not}IN (${list.join(", ")})`
                            : not
                              ? "1 = 1"
                              : "1 = 0"
                        : undefined;
            } else if (op === "between" || op === "notBetween") {
                const pair = bounds(
                    value,
                    options.preserveOrder || other !== undefined,
                )?.map(side);
                sql =
                    pair?.[0] && pair[1]
                        ? `${field} ${not}BETWEEN ${pair[0]} AND ${pair[1]}`
                        : undefined;
            } else if (op === "null" || op === "notNull") {
                sql = `${field} IS ${not}NULL`;
            } else {
                return null;
            }
            return sql === undefined ? undefined : { sql, params };
        },
        (group, parts) => {
            const combinator = group.combinator.toUpperCase();
            if (combinator !== "AND" && combinator !== "OR") return undefined;
            const text = parts.length
                ? parts
                      .map((part) =>
                          part.compound && parts.length > 1
                              ? `(${part.sql})`
                              : part.sql,
                      )
                      .join(` ${combinator} `)
                : combinator === "AND"
                  ? "1 = 1"
                  : "1 = 0";
            return {
                sql: group.not ? `NOT (${text})` : text,
                params: parts.flatMap((part) => part.params),
                // a group of one part is that part: compound when it is
                compound:
                    !group.not && (parts.length > 1 || parts[0]?.compound),
            };
        },
    );
    // each NUL becomes its placeholder, numbered in order
    let n = 0;
    const sql = (result?.sql ?? "1 = 1").replace(/\0/g, () =>
        placeholder === "?"
            ? "?"
            : `${placeholder[0]}${placeholder.slice(1, -1)}${++n}`,
    );
    return { sql, params: [...(result?.params ?? [])], skipped };
}
