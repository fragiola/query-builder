import { describe, expect, it } from "vitest";
import { parseMongoDb } from "../../../src/parse/mongodb/index";

const rules = (query: unknown) => parseMongoDb(query).query?.query;

describe("parseMongoDb", () => {
    it("reads fields, operators, regexes, $expr, and several keys as and", () => {
        expect(
            rules({
                name: "Ada",
                age: { $gte: 1, $lte: 9 },
                born: null,
                left: { $ne: null },
                tags: { $in: ["a"], $nin: ["b"] },
                a: { $regex: "x\\.y" },
                b: { $regex: "^st" },
                c: { $regex: "end$" },
                d: { $not: { $regex: "no" } },
                $expr: { $gt: ["$age", "$height"] },
            })?.rules,
        ).toEqual([
            { type: "rule", field: "name", operator: "=", value: "Ada" },
            { type: "rule", field: "age", operator: "between", value: [1, 9] },
            { type: "rule", field: "born", operator: "null", value: null },
            { type: "rule", field: "left", operator: "notNull", value: null },
            { type: "rule", field: "tags", operator: "in", value: ["a"] },
            { type: "rule", field: "tags", operator: "notIn", value: ["b"] },
            { type: "rule", field: "a", operator: "contains", value: "x.y" },
            { type: "rule", field: "b", operator: "startsWith", value: "st" },
            { type: "rule", field: "c", operator: "endsWith", value: "end" },
            { type: "rule", field: "d", operator: "notContains", value: "no" },
            {
                type: "rule",
                field: "age",
                operator: ">",
                value: "height",
                valueSource: "field",
            },
        ]);
    });

    it("reads $and, $or and $nor (a negated $or, or the negation of its one condition)", () => {
        expect(
            rules({
                $or: [
                    { a: 1 },
                    { $nor: [{ $and: [{ b: 2 }, { c: 3 }] }] },
                    { $nor: [{ d: 4 }, { e: 5 }] },
                ],
            }),
        ).toEqual({
            type: "group",
            combinator: "or",
            rules: [
                { type: "rule", field: "a", operator: "=", value: 1 },
                {
                    type: "group",
                    combinator: "and",
                    not: true,
                    rules: [
                        { type: "rule", field: "b", operator: "=", value: 2 },
                        { type: "rule", field: "c", operator: "=", value: 3 },
                    ],
                },
                {
                    type: "group",
                    combinator: "or",
                    not: true,
                    rules: [
                        { type: "rule", field: "d", operator: "=", value: 4 },
                        { type: "rule", field: "e", operator: "=", value: 5 },
                    ],
                },
            ],
        });
        expect(rules({ $nor: [{ a: 1 }] })).toEqual({
            type: "group",
            combinator: "and",
            rules: [{ type: "rule", field: "a", operator: "!=", value: 1 }],
        });
        expect(rules({})).toEqual({
            type: "group",
            combinator: "and",
            rules: [],
        });
    });

    it("answers what it cannot read with an issue at its JSON path", () => {
        expect(parseMongoDb({ a: { $size: 2 } }).issues).toEqual([
            { message: '"$size" is not supported', at: "/a/$size" },
        ]);
        expect(parseMongoDb({ $where: "x" }).issues).toEqual([
            { message: '"$where" is not supported', at: "/$where" },
        ]);
        expect(parseMongoDb({ $or: {} }).issues).toEqual([
            { message: "expected an array", at: "/$or" },
        ]);
        expect(parseMongoDb({ a: { $regex: "^a.*b" } }).issues[0]?.at).toBe(
            "/a/$regex",
        );
        // a field compared with an empty document is no condition this parser reads
        expect(parseMongoDb({ a: {} })).toEqual({
            query: null,
            issues: [{ message: "expected an operator", at: "/a" }],
        });
        expect(parseMongoDb({ $and: [{ a: 1 }, { b: {} }] }).issues).toEqual([
            { message: "expected an operator", at: "/$and/1/b" },
        ]);
        expect(parseMongoDb({}).issues).toEqual([]);
        expect(parseMongoDb("x")).toEqual({
            query: null,
            issues: [{ message: "expected an object", at: "" }],
        });
    });
});
