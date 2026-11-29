// The formatters' and the SQL parser's deterministic work counts (AGENTS.md, Hot paths H3, H4): a
// format visits each node once; a parse does the same work for each token, whatever the size.
import { afterEach, describe, expect, it, vi } from "vitest";
import { formatCel } from "../../src/format/cel/index";
import { formatJsonLogic } from "../../src/format/jsonlogic/index";
import { formatMongoDb } from "../../src/format/mongodb/index";
import { formatSql } from "../../src/format/sql/index";
import type { QueryDocument } from "../../src/index";
import { parseSql } from "../../src/parse/sql/index";
import { bigQuery, FIELDS, modelOf } from "../fixture";

afterEach(() => {
    vi.restoreAllMocks();
});

/** A loaded document wrapped so every read of a node's `type` is counted. */
function counted(json: unknown, reads: { count: number }): unknown {
    if (Array.isArray(json)) return json.map((each) => counted(each, reads));
    if (json === null || typeof json !== "object") return json;
    const copy = Object.fromEntries(
        Object.entries(json).map(([key, value]) => [
            key,
            key === "value" ? value : counted(value, reads),
        ]),
    );
    return "type" in copy
        ? new Proxy(copy, {
              get(target, key, receiver) {
                  if (key === "type") reads.count++;
                  return Reflect.get(target, key, receiver);
              },
          })
        : copy;
}

describe("H3: a format visits each node once", () => {
    it.each([
        ["sql", (query: QueryDocument) => formatSql(query, { fields: FIELDS })],
        [
            "mongodb",
            (query: QueryDocument) => formatMongoDb(query, { fields: FIELDS }),
        ],
        [
            "jsonlogic",
            (query: QueryDocument) =>
                formatJsonLogic(query, { fields: FIELDS }),
        ],
        ["cel", (query: QueryDocument) => formatCel(query, { fields: FIELDS })],
    ])("%s: each node's type read once, 1,005 nodes", (_, format) => {
        const reads = { count: 0 };
        const query = counted(
            modelOf(bigQuery(1000, 5)).get("query-json"),
            reads,
        ) as QueryDocument;
        const { skipped } = format(query) as { skipped: unknown[] };
        expect(skipped).toEqual([]);
        expect(reads.count).toBe(1005);
    });
});

describe("H4: a parse is linear in its tokens", () => {
    it("reads the same number of tokens more for each hundred rules more", () => {
        const exec = vi.spyOn(RegExp.prototype, "exec");
        const calls = (rules: number) => {
            const { sql } = formatSql(
                modelOf(bigQuery(rules, 5)).get("query-json"),
                { fields: FIELDS, inline: true },
            );
            exec.mockClear();
            expect(parseSql(sql).issues).toEqual([]);
            return exec.mock.calls.length;
        };
        const [a, b, c] = [calls(100), calls(200), calls(300)];
        expect(c - b).toBe(b - a);
        // a hundred rules are 650 tokens more (6.5 a rule with its AND): one regex run each, and
        // one for each of the 50 rules whose operator is checked (the LIKEs take another path)
        expect(b - a).toBe(700);
    });
});
