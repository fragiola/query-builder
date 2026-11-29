import { describe, expect, it } from "vitest";
import { formatMongoDb } from "../../../src/format/mongodb/index";
import { doc, FIELDS, group, rule } from "../query-of";

const mongo = (root: ReturnType<typeof group>, options = {}) =>
    formatMongoDb(doc(root), { fields: FIELDS, ...options });

describe("formatMongoDb", () => {
    it("writes every operator", () => {
        const { query, skipped } = mongo(
            group("and", [
                rule("name", "=", "a"),
                rule("name", "!=", "b"),
                rule("age", "<", 1),
                rule("age", "<=", 2),
                rule("age", ">", 3),
                rule("age", ">=", 4),
                rule("country", "in", ["pt"]),
                rule("country", "notIn", ["br"]),
                rule("name", "contains", "a.b"),
                rule("name", "startsWith", "(x"),
                rule("name", "endsWith", "y$"),
                rule("name", "notContains", "z"),
                rule("age", "between", [9, 1]),
                rule("age", "notBetween", [1, 2]),
                rule("born", "null", null),
                rule("born", "notNull", null),
                rule("age", ">", "height", { valueSource: "field" }),
            ]),
        );
        expect(skipped).toEqual([]);
        expect(query).toEqual({
            $and: [
                { name: { $eq: "a" } },
                { name: { $ne: "b" } },
                { age: { $lt: 1 } },
                { age: { $lte: 2 } },
                { age: { $gt: 3 } },
                { age: { $gte: 4 } },
                { country: { $in: ["pt"] } },
                { country: { $nin: ["br"] } },
                { name: { $regex: "a\\.b" } },
                { name: { $regex: "^\\(x" } },
                { name: { $regex: "y\\$$" } },
                { name: { $not: { $regex: "z" } } },
                { age: { $gte: 1, $lte: 9 } },
                { $or: [{ age: { $lt: 1 } }, { age: { $gt: 2 } }] },
                { born: null },
                { born: { $ne: null } },
                { $expr: { $gt: ["$age", "$height"] } },
            ],
        });
    });

    it("writes a negated group as $nor, never a field-level $not of a condition", () => {
        expect(
            mongo(
                group("or", [
                    rule("age", "=", 1),
                    group("and", [rule("name", "=", "x")], { not: true }),
                ]),
            ).query,
        ).toEqual({
            $or: [
                { age: { $eq: 1 } },
                { $nor: [{ $and: [{ name: { $eq: "x" } }] }] },
            ],
        });
        expect(mongo(group("and", [], { not: true })).query).toEqual({
            $nor: [{}],
        });
        expect(mongo(group("and", [])).query).toEqual({});
        // an empty `or` matches nothing: `$nor` of the match-all filter
        expect(mongo(group("or", [])).query).toEqual({ $nor: [{}] });
        expect(mongo(group("or", [], { not: true })).query).toEqual({
            $nor: [{ $nor: [{}] }],
        });
    });

    it("skips muted nodes, unknown fields, unknown operators and values that do not fit", () => {
        const { query, skipped } = mongo(
            group("and", [
                rule("x", "=", 1),
                rule("age", "near", 1),
                rule("age", "in", 1),
                rule("name", "contains", 3),
                rule("age", "=", 1, { muted: true }),
            ]),
        );
        expect(query).toEqual({});
        expect(skipped.map(({ reason }) => reason)).toEqual([
            "unknown-field",
            "unknown-operator",
            "invalid-value",
            "invalid-value",
        ]);
    });
});
