// SQL (D6): a WHERE clause into a document, by recursive descent over a small tokenizer (linear in
// the tokens, H4). It reads `AND`/`OR`/`NOT` (NOT binds tighter than AND, AND than OR), parentheses,
// comparisons, `[NOT] LIKE … [ESCAPE …]`, `[NOT] IN (…)`, `[NOT] BETWEEN … AND …`, `IS [NOT] NULL`,
// quoted identifiers of every dialect, string, number, boolean and null literals, and placeholders
// (`?`, `$1`, `@p1`, `:p1`) filled from `params`, and `1 = 1`, the match-all (`formatSql` of an
// empty query): no condition, so the empty query at the root and left out inside a group; `1 = 0`
// is a constant false, an issue. A `SELECT … WHERE` prefix is skipped. Anything else is an issue
// with its offset, never a throw. Hand-written, no grammar generator.
import type { JsonValue } from "../../schema/json-schema";
import {
    CONSTANT_FALSE,
    groupOf,
    isEmpty,
    negated,
    type ParsedNode,
    type ParseResult,
    ParseStop,
    parsing,
    ruleOf,
} from "../shared/nodes";

/** The options of `parseSql`. */
export interface ParseSqlOptions {
    /** `mysql` reads a backslash in a string as an escape (default: the standard, `''` only) */
    readonly dialect?: "ansi" | "postgres" | "mysql" | "sqlite" | "mssql";
    /** the values of the placeholders, in order (`:p1` and `$1` are `params[0]`) */
    readonly params?: readonly JsonValue[];
}

interface Token {
    /** `word`, `id` (quoted identifier), `str`, `num`, `param`, an operator or punctuation */
    readonly kind: string;
    readonly text: string;
    /** a word's text in upper case (the keywords' spelling), else empty */
    readonly word: string;
    readonly at: number;
}

const KINDS = ["str", "id", "num", "param", "word", "op"] as const;

/** The keywords that are never a column unquoted (a quoted one is: `"and"`). */
const RESERVED = /^(AND|OR|NOT|IN|BETWEEN|LIKE|IS|ESCAPE)$/;

/** The token pattern: a string (MySQL's with backslash escapes), a quoted identifier, … */
const tokenPattern = (mysql: boolean) =>
    new RegExp(
        `\\s*(?:(?<str>'(?:[^'${mysql ? "\\\\" : ""}]|''${mysql ? "|\\\\[\\s\\S]" : ""})*')|(?<id>"(?:[^"]|"")*"|\`(?:[^\`]|\`\`)*\`|\\[(?:[^\\]]|\\]\\])*\\])|(?<num>-?\\d+(?:\\.\\d+)?(?:e[+-]?\\d+)?)|(?<param>\\?|[$@:]\\w+)|(?<word>[A-Za-z_][\\w.]*)|(?<op><>|!=|<=|>=|[=<>(),]))`,
        "iy",
    );

/** The tokens of a text (one pass), or an issue at the first character it cannot read. */
function tokensOf(sql: string, mysql: boolean): Token[] {
    const pattern = tokenPattern(mysql);
    const tokens: Token[] = [];
    while (pattern.lastIndex < sql.length) {
        const from = pattern.lastIndex;
        const match = pattern.exec(sql);
        const groups = match?.groups;
        if (!groups) {
            // only blanks are left, or a character no token starts with
            const blanks = /^\s*/.exec(sql.slice(from))?.[0].length ?? 0;
            if (from + blanks === sql.length) break;
            throw new ParseStop("unexpected character", from + blanks);
        }
        const kind = KINDS.find((name) => groups[name] !== undefined) ?? "op";
        const text = groups[kind] ?? "";
        tokens.push({
            kind: kind === "op" ? text : kind,
            text,
            word: kind === "word" ? text.toUpperCase() : "",
            at: pattern.lastIndex - text.length,
        });
    }
    return tokens;
}

/** Parses a SQL WHERE clause into a document. */
export function parseSql(
    sql: string,
    options: ParseSqlOptions = {},
): ParseResult {
    return parsing(() => {
        // a SELECT … WHERE prefix: the clause starts after the WHERE (blanked, so offsets hold)
        const where = /^\s*select\b[\s\S]*?\bwhere\b/i.exec(sql)?.[0] ?? "";
        const tokens = tokensOf(
            " ".repeat(where.length) + sql.slice(where.length),
            options.dialect === "mysql",
        );
        let i = 0;
        let param = 0;
        let patternAt = 0;
        const peek = () => tokens[i];
        const stop = (message: string): never => {
            throw new ParseStop(message, peek()?.at ?? sql.length);
        };
        const isWord = (word: string, token = peek()) => token?.word === word;
        const accept = (word: string) => isWord(word) && Boolean(++i);
        const expect = (kind: string) =>
            peek()?.kind === kind ? tokens[i++] : stop(`expected "${kind}"`);

        /** A quoted identifier's name: its closing quote doubled inside is one. */
        const unquote = (token: Token) => {
            const close = token.text.at(-1) ?? "";
            return token.text.slice(1, -1).replaceAll(close + close, close);
        };
        /** A string literal's text: `''` is a quote; MySQL's backslash escapes too. */
        const string = (token: Token) =>
            token.text
                .slice(1, -1)
                .replace(
                    options.dialect === "mysql" ? /''|\\([\s\S])/g : /''/g,
                    (pair: string, char?: string) =>
                        pair === "''"
                            ? "'"
                            : ((
                                  {
                                      n: "\n",
                                      t: "\t",
                                      r: "\r",
                                      0: "\0",
                                  } as Record<string, string>
                              )[char ?? ""] ??
                              char ??
                              ""),
                );
        /** A value: a literal, a placeholder's value, or a field (the `field` value source). */
        const value = (): { value: JsonValue; field?: boolean } => {
            const token = peek() ?? stop("expected a value");
            i++;
            switch (token.kind) {
                case "str":
                    return { value: string(token) };
                case "num": {
                    const number = Number(token.text);
                    if (!Number.isFinite(number))
                        throw new ParseStop("a number out of range", token.at);
                    return { value: number };
                }
                case "id":
                    return { value: unquote(token), field: true };
                case "param": {
                    const n =
                        token.text === "?"
                            ? param++
                            : Number(token.text.replace(/\D/g, "")) - 1;
                    if (
                        !options.params ||
                        n < 0 ||
                        n >= options.params.length
                    ) {
                        throw new ParseStop(
                            `no value for ${token.text}`,
                            token.at,
                        );
                    }
                    return { value: options.params[n] ?? null };
                }
                case "word": {
                    const word = token.text.toUpperCase();
                    if (word === "TRUE" || word === "FALSE")
                        return { value: word === "TRUE" };
                    if (word === "NULL") return { value: null };
                    // a keyword is no column: `age > AND` is missing its value
                    if (RESERVED.test(word)) break;
                    return { value: token.text, field: true };
                }
            }
            throw new ParseStop("expected a value", token.at);
        };
        const field = () => {
            const token = peek();
            if (token?.kind === "id") {
                i++;
                return unquote(token);
            }
            if (
                token?.kind === "word" &&
                !/^(NULL|TRUE|FALSE)$/i.test(token.text) &&
                !RESERVED.test(token.word)
            ) {
                i++;
                return token.text;
            }
            return stop("expected a field");
        };
        /** A LIKE pattern as an operator and a value: its wildcards only at the ends. */
        const like = (
            pattern: string,
            escapeChar: string | undefined,
            not: boolean,
        ) => {
            const parts: string[] = [];
            let text = "";
            for (let k = 0; k < pattern.length; k++) {
                const char = pattern[k] as string;
                if (char === escapeChar) text += pattern[++k] ?? "";
                else if (char === "%" || char === "_") {
                    parts.push(text, char);
                    text = "";
                } else text += char;
            }
            parts.push(text);
            // [text] , ["", "%", text], [text, "%", ""], ["", "%", text, "%", ""]
            const [first = "", second, third] = parts;
            const negate = (operator: string) =>
                not
                    ? `not${operator[0]?.toUpperCase()}${operator.slice(1)}`
                    : operator;
            if (parts.length === 1) return [not ? "!=" : "=", first] as const;
            if (parts.length === 3 && second === "%" && first === "")
                return [negate("endsWith"), third ?? ""] as const;
            if (parts.length === 3 && second === "%" && third === "")
                return [negate("startsWith"), first] as const;
            if (
                parts.length === 5 &&
                first === "" &&
                second === "%" &&
                parts[3] === "%" &&
                parts[4] === ""
            ) {
                return [negate("contains"), third ?? ""] as const;
            }
            throw new ParseStop(
                "a LIKE pattern with wildcards inside is not supported",
                patternAt,
            );
        };
        const comparison = (): ParsedNode => {
            // `1 = 1` is the match-all (an empty group), `1 = 0` a constant false
            const [one, equals, other] = tokens.slice(i, i + 3);
            if (
                one?.kind === "num" &&
                equals?.kind === "=" &&
                other?.kind === "num"
            ) {
                if (Number(one.text) !== Number(other.text))
                    throw new ParseStop(CONSTANT_FALSE, one.at);
                i += 3;
                return groupOf("and", []);
            }
            const name = field();
            const not = accept("NOT");
            if (accept("IS")) {
                const isNot = accept("NOT");
                if (!accept("NULL")) stop("expected NULL");
                return ruleOf(name, isNot ? "notNull" : "null", null);
            }
            if (accept("LIKE")) {
                patternAt = peek()?.at ?? sql.length;
                const pattern = value();
                const escapeChar = accept("ESCAPE") ? value().value : undefined;
                if (typeof pattern.value !== "string" || pattern.field)
                    return stop("expected a pattern");
                const [operator, text] = like(
                    pattern.value,
                    typeof escapeChar === "string" ? escapeChar : undefined,
                    not,
                );
                return ruleOf(name, operator, text);
            }
            if (accept("IN")) {
                expect("(");
                const list: JsonValue[] = [];
                let fields: boolean | undefined;
                while (peek()?.kind !== ")") {
                    if (list.length) expect(",");
                    const each = value();
                    // all values or all fields: a mix has no form in a rule
                    if (list.length && !each.field !== !fields) {
                        throw new ParseStop(
                            "expected only values or only fields",
                            tokens[i - 1]?.at ?? 0,
                        );
                    }
                    fields = each.field;
                    list.push(each.value);
                }
                i++;
                return ruleOf(
                    name,
                    not ? "notIn" : "in",
                    list,
                    fields ? "field" : undefined,
                );
            }
            if (accept("BETWEEN")) {
                const low = value();
                if (!accept("AND")) stop("expected AND");
                const high = value();
                // two values or two fields: a mix has no form in a rule
                if (low.field !== high.field) {
                    throw new ParseStop(
                        "expected two values or two fields",
                        tokens[i - 1]?.at ?? 0,
                    );
                }
                return ruleOf(
                    name,
                    not ? "notBetween" : "between",
                    [low.value, high.value],
                    low.field && high.field ? "field" : undefined,
                );
            }
            if (not) stop("expected LIKE, IN or BETWEEN");
            const operator = peek()?.kind ?? "";
            if (!/^(=|<>|!=|<|<=|>|>=)$/.test(operator))
                stop("expected an operator");
            i++;
            const right = value();
            return ruleOf(
                name,
                operator === "<>" ? "!=" : operator,
                right.value,
                right.field ? "field" : undefined,
            );
        };
        /** A chain of one combinator: its operands flattened into one group. */
        const chain = (word: string, operand: () => ParsedNode): ParsedNode => {
            const first = operand();
            if (!isWord(word)) return first;
            const rules = [first];
            while (accept(word)) rules.push(operand());
            return groupOf(word.toLowerCase(), rules);
        };
        const unary = (): ParsedNode => {
            // NOT ( … ) is a negated group, NOT of a comparison its opposite operator
            const at = peek()?.at ?? sql.length;
            if (accept("NOT")) {
                const parenthesized = peek()?.kind === "(";
                const inner = unary();
                return !parenthesized || isEmpty(inner)
                    ? negated(inner, at)
                    : inner.type === "rule" || inner.not
                      ? groupOf("and", [inner], true)
                      : { ...inner, not: true };
            }
            if (peek()?.kind !== "(") return comparison();
            i++;
            const inner = or();
            expect(")");
            return inner;
        };
        const and = () => chain("AND", unary);
        const or = (): ParsedNode => chain("OR", and);
        const root = or();
        if (peek()) stop("unexpected text");
        // a chain of match-alls only is the empty query
        return isEmpty(root) ? groupOf("and", []) : root;
    });
}
