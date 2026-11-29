// The match-all and the constant false in every parser (Epic #26, Issue #23): what the formatters
// write for an empty query (SQL `1 = 1`, MongoDB `{}`, JsonLogic `true`) reads back as the empty
// query, and is left out inside a group; a constant false has no document form and is an issue
// with its offset or JSON path. Nothing throws.
import { describe, expect, it } from "vitest";
import { parseJsonLogic } from "../../src/parse/jsonlogic/index";
import { parseMongoDb } from "../../src/parse/mongodb/index";
import { parseSql } from "../../src/parse/sql/index";

const EMPTY = {
    query: {
        version: 1,
        query: { type: "group", combinator: "and", rules: [] },
    },
    issues: [],
};

const age = { type: "rule", field: "age", operator: ">", value: 3 };

/** A document of the one rule `age > 3`, as a parser builds it. */
const ageOnly = (combinator = "and") => ({
    query: {
        version: 1,
        query: { type: "group", combinator, rules: [age] },
    },
    issues: [],
});

const constantFalse = (at: number | string) => ({
    query: null,
    issues: [{ message: "a constant false has no query form", at }],
});

describe("parseSql: the match-all and the constant false", () => {
    it("reads 1 = 1 as the empty query, alone, parenthesized or in a chain", () => {
        expect(parseSql("1 = 1")).toEqual(EMPTY);
        expect(parseSql("(1 = 1)")).toEqual(EMPTY);
        expect(parseSql("1 = 1 AND 1 = 1")).toEqual(EMPTY);
        expect(parseSql("SELECT * FROM t WHERE 1 = 1")).toEqual(EMPTY);
    });

    it("leaves 1 = 1 out inside a group", () => {
        expect(parseSql('"age" > 3 AND 1 = 1')).toEqual(ageOnly());
        expect(parseSql("1 = 1 OR age > 3")).toEqual(ageOnly("or"));
        expect(parseSql("age > 3 AND (1 = 1 OR 1 = 1)")).toEqual(ageOnly());
    });

    it("answers a constant false with an issue at its offset", () => {
        expect(parseSql("1 = 0")).toEqual(constantFalse(0));
        expect(parseSql("age > 3 AND 1 = 0")).toEqual(constantFalse(12));
        expect(parseSql("NOT (1 = 1)")).toEqual(constantFalse(0));
        expect(parseSql("age > 3 OR NOT 1 = 1")).toEqual(constantFalse(11));
    });
});

describe("parseMongoDb: the match-all and the constant false", () => {
    it("reads {} as the empty query, and leaves it out inside a group", () => {
        expect(parseMongoDb({})).toEqual(EMPTY);
        expect(parseMongoDb({ $and: [{}] })).toEqual(EMPTY);
        expect(parseMongoDb({ $and: [{ age: { $gt: 3 } }, {}] })).toEqual(
            ageOnly(),
        );
        expect(parseMongoDb({ $or: [{}, { age: { $gt: 3 } }] })).toEqual(
            ageOnly("or"),
        );
    });

    it("answers a $nor of the match-all with an issue at its JSON path", () => {
        expect(parseMongoDb({ $nor: [{}] })).toEqual(constantFalse("/$nor/0"));
        expect(
            parseMongoDb({ $and: [{ age: { $gt: 3 } }, { $nor: [{}] }] }),
        ).toEqual(constantFalse("/$and/1/$nor/0"));
        expect(parseMongoDb({ $nor: [{ age: 1 }, {}] })).toEqual(
            constantFalse("/$nor/1"),
        );
    });
});

describe("parseJsonLogic: the match-all and the constant false", () => {
    it("reads true as the empty query, and leaves it out inside a group", () => {
        expect(parseJsonLogic(true)).toEqual(EMPTY);
        expect(parseJsonLogic({ and: [true] })).toEqual(EMPTY);
        expect(
            parseJsonLogic({ and: [{ ">": [{ var: "age" }, 3] }, true] }),
        ).toEqual(ageOnly());
        expect(parseJsonLogic({ "!!": true })).toEqual(EMPTY);
    });

    it("answers false, and a negated true, with an issue at its JSON path", () => {
        expect(parseJsonLogic(false)).toEqual(constantFalse(""));
        expect(
            parseJsonLogic({ and: [{ ">": [{ var: "age" }, 3] }, false] }),
        ).toEqual(constantFalse("/and/1"));
        expect(parseJsonLogic({ "!": true })).toEqual(constantFalse("/!"));
        expect(parseJsonLogic({ "!": { or: [] } })).toEqual(
            constantFalse("/!"),
        );
    });
});
