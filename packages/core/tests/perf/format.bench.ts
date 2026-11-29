// H3 (format 1,000 rules to SQL, ≤ 2 ms) and H4 (parse a 1,000-rule SQL string, ≤ 10 ms).
import { describe, test } from "vitest";
import { formatSql } from "../../src/format/sql/index";
import { parseSql } from "../../src/parse/sql/index";
import { report } from "../bench/report";
import { bigQuery, FIELDS, modelOf } from "../fixture";

describe("the formatters' hot paths", () => {
    const query = modelOf(bigQuery(1000, 5)).get("query-json");

    test("H3: format 1,000 rules to SQL", async ({ bench }) => {
        report(
            "H3 format 1,000 rules to SQL",
            await bench("H3 formatSql", () =>
                formatSql(query, { fields: FIELDS }),
            ).run(),
            2,
        );
    });

    test("H4: parse a 1,000-rule SQL string", async ({ bench }) => {
        const { sql } = formatSql(query, { fields: FIELDS, inline: true });
        report(
            "H4 parse a 1,000-rule SQL string",
            await bench("H4 parseSql", () => parseSql(sql)).run(),
            10,
        );
    });
});
