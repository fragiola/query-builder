// What an untrusted document or input cannot do to the formatters and parsers (the review of Epic
// #5): an operator named like an Object.prototype member is no operator, deep nesting is an issue,
// and a NUL never becomes a placeholder.
import { describe, expect, it } from "vitest";
import { formatCel } from "../../src/format/cel/index";
import { formatJsonLogic } from "../../src/format/jsonlogic/index";
import { formatMongoDb } from "../../src/format/mongodb/index";
import { formatSql } from "../../src/format/sql/index";
import { parseJsonLogic } from "../../src/parse/jsonlogic/index";
import { parseMongoDb } from "../../src/parse/mongodb/index";
import { parseSql } from "../../src/parse/sql/index";
import { doc, FIELDS, group, rule } from "./query-of";

const PROTOTYPE_KEYS = [
    "toString",
    "constructor",
    "__proto__",
    "hasOwnProperty",
    "valueOf",
];

describe("hostile input", () => {
    it("skips an operator named like an Object.prototype member, in every formatter", () => {
        for (const operator of PROTOTYPE_KEYS) {
            const query = doc(group("and", [rule("name", operator, "v")]));
            for (const format of [
                formatSql,
                formatMongoDb,
                formatJsonLogic,
                formatCel,
            ]) {
                const result = format(query, { fields: FIELDS }) as {
                    skipped: { reason: string }[];
                };
                expect(
                    result.skipped.map(({ reason }) => reason),
                    `${format.name} ${operator}`,
                ).toEqual(["unknown-operator"]);
            }
        }
    });

    it("refuses such an operator in the parsers", () => {
        expect(parseMongoDb({ a: { constructor: 1 } }).issues).toHaveLength(1);
        expect(
            parseMongoDb({ $expr: { toString: ["$a", "$b"] } }).issues,
        ).toHaveLength(1);
        expect(
            parseJsonLogic({ constructor: [{ var: "a" }, 1] }).issues,
        ).toHaveLength(1);
        expect(
            parseJsonLogic({ toString: [5, { var: "a" }] }).issues,
        ).toHaveLength(1);
    });

    it("answers nesting deeper than the stack with an issue, never a throw", () => {
        expect(
            parseSql(`${"(".repeat(20_000)}a = 1${")".repeat(20_000)}`).issues,
        ).toEqual([{ message: "nested too deeply", at: 0 }]);
        let mongo: unknown = { a: 1 };
        let logic: unknown = { "==": [{ var: "a" }, 1] };
        for (let i = 0; i < 20_000; i++) {
            mongo = { $and: [mongo] };
            logic = { "!": [logic] };
        }
        expect(parseMongoDb(mongo).issues[0]?.message).toBe(
            "nested too deeply",
        );
        expect(parseJsonLogic(logic).issues[0]?.message).toBe(
            "nested too deeply",
        );
    });

    it("never writes a NUL of a value inline (it marks a placeholder), and passes it as a parameter", () => {
        const query = doc(group("and", [rule("name", "=", "a\0b")]));
        expect(
            formatSql(query, {
                fields: FIELDS,
                inline: true,
                dialect: "postgres",
            }),
        ).toMatchObject({
            sql: "1 = 1",
            skipped: [{ reason: "invalid-value" }],
        });
        expect(
            formatSql(query, { fields: FIELDS, dialect: "postgres" }),
        ).toEqual({
            sql: '"name" = $1',
            params: ["a\0b"],
            skipped: [],
        });
    });

    it("reads only what it can write back: mixed BETWEEN bounds and IN lists, out-of-range numbers, field paths, escapes", () => {
        expect(parseSql("a BETWEEN b AND 5").issues).toEqual([
            { message: "expected two values or two fields", at: 16 },
        ]);
        expect(parseSql("a IN (b, 5)").issues).toEqual([
            { message: "expected only values or only fields", at: 9 },
        ]);
        expect(parseSql("a NOT IN (1, b)").issues).toEqual([
            { message: "expected only values or only fields", at: 13 },
        ]);
        expect(parseSql("a = 1e999").issues).toEqual([
            { message: "a number out of range", at: 4 },
        ]);
        expect(
            parseMongoDb({ $expr: { $eq: ["age", "$b"] } }).issues,
        ).toHaveLength(1);
        expect(parseMongoDb({ a: { $regex: "\\d" } }).issues).toHaveLength(1);
        expect(
            parseMongoDb({ a: { $regex: "x\\.y" } }).query?.query.rules[0],
        ).toMatchObject({ value: "x.y" });
        expect(
            parseJsonLogic({ "<": [1, { var: "x" }, 5] }).issues,
        ).toHaveLength(1);
        expect(
            parseJsonLogic({ "<=": [{ var: "lo" }, { var: "x" }, 10] }).issues,
        ).toHaveLength(1);
    });
});
