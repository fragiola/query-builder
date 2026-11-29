// Joined multi-value strings in every format (Epic #26, Issue #24): a raw document's `between` "1,5"
// or `in` "a, b ,c" is written like its array form, and a document the model loaded formats the
// same as the array form.
import { describe, expect, it } from "vitest";
import { formatCel } from "../../src/format/cel/index";
import { formatJsonLogic } from "../../src/format/jsonlogic/index";
import { formatMongoDb } from "../../src/format/mongodb/index";
import { formatSql } from "../../src/format/sql/index";
import type { QueryDocument } from "../../src/index";
import { createQueryBuilderModel } from "../../src/index";
import { doc, FIELDS, group, rule } from "./query-of";

const FORMATS = {
    sql: (query: QueryDocument) => formatSql(query, { fields: FIELDS }),
    mongodb: (query: QueryDocument) => formatMongoDb(query, { fields: FIELDS }),
    jsonlogic: (query: QueryDocument) =>
        formatJsonLogic(query, { fields: FIELDS }),
    cel: (query: QueryDocument) => formatCel(query, { fields: FIELDS }),
};

/** The same query with its multi-value rules joined, and as arrays (the same ids). */
const pair = () => {
    const joined = doc(
        group("and", [
            rule("age", "between", " 1 , 5 "),
            rule("height", "notBetween", "9,2"),
            rule("name", "in", "Ada, Grace ,Lin"),
            rule("country", "notIn", "pt,br"),
        ]),
    );
    const values = [
        [1, 5],
        [9, 2],
        ["Ada", "Grace", "Lin"],
        ["pt", "br"],
    ];
    const arrays = {
        ...joined,
        query: {
            ...joined.query,
            rules: joined.query.rules.map((each, i) => ({
                ...each,
                value: values[i] ?? null,
            })),
        },
    } as QueryDocument;
    return { joined, arrays };
};

describe.each(Object.entries(FORMATS))(
    "%s: joined multi-value strings",
    (_, format) => {
        it("writes a joined between and in like their array form", () => {
            const { joined, arrays } = pair();
            const result = format(joined);
            expect(result.skipped).toEqual([]);
            expect(result).toEqual(format(arrays));
        });

        it("formats a document the model loaded like its array form", () => {
            const { joined, arrays } = pair();
            const loaded = createQueryBuilderModel(joined, {
                fields: FIELDS,
            }).get("query-json");
            expect(format(loaded)).toEqual(format(arrays));
        });

        it("skips a joined string that does not split into two bounds", () => {
            const query = doc(
                group("and", [rule("age", "between", "1 and 5")]),
            );
            expect(format(query).skipped).toMatchObject([
                { reason: "invalid-value" },
            ]);
        });
    },
);

describe("formatSql of a joined between", () => {
    it("writes BETWEEN ? AND ? with its numbers", () => {
        expect(
            formatSql(doc(group("and", [rule("age", "between", "1,5")])), {
                fields: FIELDS,
            }),
        ).toEqual({
            sql: '"age" BETWEEN ? AND ?',
            params: [1, 5],
            skipped: [],
        });
    });
});
