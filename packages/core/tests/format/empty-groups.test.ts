// Empty groups and empty `in` lists in every format (Epic #26, Issue #23): a group with nothing to
// write is no condition, left out of its parent whatever its combinator and negation; an empty
// query is the format's match-all; an empty `in` / `notIn` list is an unfinished rule, left out as
// `invalid-value`. No format ever writes a constant false.
import { describe, expect, it } from "vitest";
import { formatCel } from "../../src/format/cel/index";
import { formatJsonLogic } from "../../src/format/jsonlogic/index";
import { formatMongoDb } from "../../src/format/mongodb/index";
import type { Skipped } from "../../src/format/shared/walk";
import { formatSql } from "../../src/format/sql/index";
import { doc, FIELDS, group, rule } from "./query-of";

type Root = ReturnType<typeof group>;

/** Each format's output (as one comparable value) and its skipped nodes. */
const FORMATS: Record<
    string,
    {
        readonly write: (root: Root) => {
            output: unknown;
            skipped: Skipped[];
        };
        readonly matchAll: unknown;
        /** the output of the one rule `age > 3` */
        readonly ageOver3: unknown;
    }
> = {
    sql: {
        write: (root) => {
            const { sql, params, skipped } = formatSql(doc(root), {
                fields: FIELDS,
            });
            return { output: { sql, params }, skipped };
        },
        matchAll: { sql: "1 = 1", params: [] },
        ageOver3: { sql: '"age" > ?', params: [3] },
    },
    mongodb: {
        write: (root) => {
            const { query, skipped } = formatMongoDb(doc(root), {
                fields: FIELDS,
            });
            return { output: query, skipped };
        },
        matchAll: {},
        ageOver3: { $and: [{ age: { $gt: 3 } }] },
    },
    jsonlogic: {
        write: (root) => {
            const { logic, skipped } = formatJsonLogic(doc(root), {
                fields: FIELDS,
            });
            return { output: logic, skipped };
        },
        matchAll: true,
        ageOver3: { and: [{ ">": [{ var: "age" }, 3] }] },
    },
    cel: {
        write: (root) => {
            const { cel, skipped } = formatCel(doc(root), { fields: FIELDS });
            return { output: cel, skipped };
        },
        matchAll: "true",
        ageOver3: "age > 3",
    },
};

describe.each(Object.entries(FORMATS))(
    "%s: empty groups are no condition",
    (_, format) => {
        const { write, matchAll, ageOver3 } = format;
        const age = () => rule("age", ">", 3);

        it("writes an empty root, and or or, negated or not, as the match-all", () => {
            for (const combinator of ["and", "or"]) {
                expect(write(group(combinator, [])).output).toEqual(matchAll);
                expect(
                    write(group(combinator, [], { not: true })).output,
                ).toEqual(matchAll);
            }
        });

        it("leaves an empty nested or out: and(age > 3, or()) is age > 3", () => {
            expect(write(group("and", [age(), group("or", [])]))).toEqual({
                output: ageOver3,
                skipped: [],
            });
            expect(
                write(group("and", [group("or", []), age(), group("and", [])]))
                    .output,
            ).toEqual(ageOver3);
        });

        it("leaves a negated empty group out", () => {
            expect(
                write(group("and", [age(), group("or", [], { not: true })]))
                    .output,
            ).toEqual(ageOver3);
            expect(
                write(group("and", [age(), group("and", [], { not: true })]))
                    .output,
            ).toEqual(ageOver3);
        });

        it("leaves out a group whose children are all muted", () => {
            const muted = group("or", [
                rule("age", "=", 1, { muted: true }),
                rule("name", "=", "x", { muted: true }),
            ]);
            expect(write(group("and", [age(), muted]))).toEqual({
                output: ageOver3,
                skipped: [],
            });
            expect(write(group("or", [muted])).output).toEqual(matchAll);
        });

        it("leaves out a group whose children are all skipped, and reports them", () => {
            const unknown = rule("shoe", "=", 42);
            const result = write(
                group("and", [age(), group("or", [unknown, group("and", [])])]),
            );
            expect(result).toEqual({
                output: ageOver3,
                skipped: [{ nodeId: unknown.id, reason: "unknown-field" }],
            });
        });

        it("leaves an empty in or notIn list out, reported as invalid-value", () => {
            for (const operator of ["in", "notIn"]) {
                const empty = rule("country", operator, []);
                expect(write(group("and", [age(), empty]))).toEqual({
                    output: ageOver3,
                    skipped: [{ nodeId: empty.id, reason: "invalid-value" }],
                });
                expect(write(group("or", [empty])).output).toEqual(matchAll);
            }
        });

        it("leaves out an empty group whose combinator it cannot write, reporting nothing", () => {
            expect(write(group("and", [age(), group("xor", [])]))).toEqual({
                output: ageOver3,
                skipped: [],
            });
        });
    },
);

describe("no format writes a constant false", () => {
    it("has no 1 = 0, $nor of the match-all or false in any output of an empty query", () => {
        const roots = [
            group("or", []),
            group("or", [], { not: true }),
            group("and", [], { not: true }),
            group("and", [rule("age", ">", 3), group("or", [])]),
            group("or", [rule("country", "in", [])]),
            group("and", [rule("country", "notIn", [])], { not: true }),
        ];
        for (const { write } of Object.values(FORMATS)) {
            for (const root of roots) {
                const text = JSON.stringify(write(root).output);
                expect(text).not.toMatch(/1 = 0|\$nor":\[\{\}\]|false/);
            }
        }
    });
});
