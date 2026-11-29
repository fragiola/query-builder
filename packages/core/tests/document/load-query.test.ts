import { describe, expect, it } from "vitest";
import {
    createQueryBuilderModel,
    QueryBuilderValidationError,
    querySchema,
    validateQuery,
} from "../../src/index";
import { validateSchema } from "../../src/schema/validate-schema";
import { bigQuery, modelOf, options, SMALL } from "../fixture";

describe("loading a document (D1)", () => {
    it("round-trips: get('query-json') gives the document back, stable", () => {
        const model = modelOf();
        const json = model.get("query-json");
        expect(json).toEqual(SMALL);
        expect(
            modelOf(JSON.parse(JSON.stringify(json))).get("query-json"),
        ).toEqual(json);
        expect(model.get("query-json")).toBe(json);
    });

    it("generates the missing ids with createId, and keeps the given ones", () => {
        const model = createQueryBuilderModel(
            {
                version: 1,
                query: {
                    type: "group",
                    combinator: "and",
                    rules: [
                        { type: "rule", field: "age", operator: "=", value: 1 },
                    ],
                },
            },
            options(),
        );
        const root = model.get("query");
        expect(root.id).toBe("id1");
        expect(root.rules[0]?.id).toBe("id2");
        // the default createId never repeats an id of the query
        const counted = createQueryBuilderModel(
            {
                version: 1,
                query: {
                    type: "group",
                    id: "n2",
                    combinator: "and",
                    rules: [
                        { type: "rule", field: "age", operator: "=", value: 1 },
                    ],
                },
            },
            { fields: options().fields },
        );
        const added = counted.run("rule.add", { groupId: "n2" });
        expect(added.ok && added.value.id).not.toBe("n2");
        expect(
            new Set(
                [
                    ...JSON.stringify(counted.get("query")).matchAll(
                        /"id":"(\w+)"/g,
                    ),
                ].map((m) => m[1]),
            ).size,
        ).toBe(3);
    });

    it("freezes the state and never freezes the app's objects", () => {
        const value = ["pt", "br"];
        const json = {
            version: 1 as const,
            query: {
                type: "group" as const,
                id: "root",
                combinator: "and",
                rules: [
                    {
                        type: "rule" as const,
                        id: "r",
                        field: "country",
                        operator: "in",
                        value,
                    },
                ],
            },
        };
        const model = createQueryBuilderModel(json, options());
        const root = model.get("query");
        expect(Object.isFrozen(root)).toBe(true);
        expect(Object.isFrozen(root.rules)).toBe(true);
        const rule = root.rules[0];
        expect(Object.isFrozen(rule)).toBe(true);
        expect(rule?.type === "rule" && Object.isFrozen(rule.value)).toBe(true);
        expect(Object.isFrozen(value)).toBe(false);
        expect(Object.isFrozen(json.query)).toBe(false);
    });

    it("throws a QueryBuilderValidationError with every issue at its JSON path", () => {
        const bad = {
            version: 1,
            query: {
                type: "group",
                id: "root",
                combinator: "xor",
                rules: [
                    {
                        type: "rule",
                        id: "a",
                        field: "age",
                        operator: "=",
                        value: 1,
                    },
                    { type: "rule", id: "a", field: "age", operator: "=" },
                    {
                        type: "rule",
                        id: "a",
                        field: "age",
                        operator: "=",
                        value: 1,
                    },
                    { type: "box", id: "c" },
                    {
                        type: "group",
                        combinator: "and",
                        rules: [
                            { type: "rule", field: 3, operator: "=", value: 1 },
                        ],
                    },
                    {
                        type: "rule",
                        field: "x",
                        operator: "=",
                        value: 1,
                        color: "red",
                    },
                ],
            },
        };
        // in document order, each node's own issues first
        expect(validateQuery(bad)).toEqual([
            {
                path: "/query/combinator",
                message: '"xor" is not a configured combinator',
            },
            { path: "/query/rules/1/value", message: "is required" },
            { path: "/query/rules/2/id", message: 'duplicate id "a"' },
            { path: "/query/rules/3/field", message: "is required" },
            { path: "/query/rules/3/operator", message: "is required" },
            { path: "/query/rules/3/value", message: "is required" },
            { path: "/query/rules/3/type", message: 'must be one of ["rule"]' },
            {
                path: "/query/rules/4/rules/0/field",
                message: "must be a string",
            },
            { path: "/query/rules/5/color", message: "is not allowed" },
        ]);
        expect(() => createQueryBuilderModel(bad as never, options())).toThrow(
            QueryBuilderValidationError,
        );
        try {
            createQueryBuilderModel(bad as never, options());
        } catch (error) {
            expect((error as QueryBuilderValidationError).issues).toEqual(
                validateQuery(bad),
            );
            expect((error as Error).message).toBe(
                'Invalid query document: /query/combinator "xor" is not a configured combinator',
            );
        }
    });

    it("refuses a document whose shape is wrong at the top", () => {
        expect(validateQuery(null)).toEqual([
            { path: "", message: "must be an object" },
        ]);
        expect(validateQuery({ version: 2, query: {} })).toEqual([
            { path: "/version", message: "must be one of [1]" },
        ]);
        expect(validateQuery({ version: 1 })).toEqual([
            { path: "/query", message: "is required" },
        ]);
        expect(
            validateQuery({
                version: 1,
                query: { type: "rule", field: "a", operator: "=", value: 1 },
            }),
        ).toEqual([
            { path: "/query/combinator", message: "is required" },
            { path: "/query/rules", message: "is required" },
            { path: "/query/type", message: 'must be one of ["group"]' },
            { path: "/query/field", message: "is not allowed" },
            { path: "/query/operator", message: "is not allowed" },
            { path: "/query/value", message: "is not allowed" },
        ]);
    });

    it("checks the combinators the model is configured with", () => {
        const json = {
            version: 1,
            query: { type: "group", combinator: "xor", rules: [] },
        };
        expect(validateQuery(json, { combinators: ["and", "xor"] })).toEqual(
            [],
        );
        expect(validateQuery(json)).toHaveLength(1);
    });

    it("publishes a JSON Schema the validator agrees with, groups nested by reference", () => {
        expect(validateSchema(SMALL, querySchema)).toEqual([]);
        expect(validateSchema(bigQuery(50, 5), querySchema)).toEqual([]);
        expect(
            validateSchema(
                {
                    version: 1,
                    query: {
                        type: "group",
                        combinator: "and",
                        rules: [
                            {
                                type: "group",
                                combinator: "or",
                                rules: [
                                    { type: "rule", field: "a", operator: "=" },
                                ],
                            },
                        ],
                    },
                },
                querySchema,
            ),
        ).toEqual([
            { path: "/query/rules/0/rules/0/value", message: "is required" },
        ]);
        expect(querySchema.$schema).toBe(
            "https://json-schema.org/draft/2020-12/schema",
        );
    });
});

describe("H2: a load visits each node once", () => {
    /** The document wrapped so every read of a node's `type` is counted. */
    function counted(json: unknown, reads: { count: number }): unknown {
        if (Array.isArray(json))
            return json.map((each) => counted(each, reads));
        if (json === null || typeof json !== "object") return json;
        const copy = Object.fromEntries(
            Object.entries(json).map(([key, value]) => [
                key,
                key === "value" ? value : counted(value, reads),
            ]),
        );
        if (!("type" in copy)) return copy;
        return new Proxy(copy, {
            get(target, key, receiver) {
                if (key === "type") reads.count++;
                return Reflect.get(target, key, receiver);
            },
        });
    }

    it("reads each node's type the same few times, whatever the size: linear", () => {
        const per = (rules: number) => {
            const reads = { count: 0 };
            const json = bigQuery(rules, 5);
            modelOf(counted(json, reads) as typeof json);
            return reads.count / (rules + 5);
        };
        // the shape check (required, then each property), the group test, the copy, the index
        expect(per(100)).toBe(5);
        expect(per(1000)).toBe(5);
        expect(per(10_000)).toBe(5);
    });
});
