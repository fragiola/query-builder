// The model's hot paths (AGENTS.md, Hot paths), reported: H1, one value in a 1,000-rule query, and
// H2, a load of 1,000 rules and of 10,000.
import { describe, test } from "vitest";
import { report } from "../bench/report";
import { bigQuery, deepestRule, modelOf } from "../fixture";

describe("the model's hot paths", () => {
    test("H1: set one rule's value in a 1,000-rule, depth-5 query", async ({
        bench,
    }) => {
        const model = modelOf(bigQuery(1000, 5));
        let n = 0;
        const result = await bench("H1 rule.set-value", () => {
            n++;
            model.run("rule.set-value", {
                ruleId: deepestRule(1000),
                value: [n, n + 1],
            });
        }).run();
        report("H1 set a value, 1,000 rules", result);
    });

    test("H2: load 1,000 and 10,000 rules", async ({ bench }) => {
        const small = bigQuery(1000, 5);
        const large = bigQuery(10_000, 5);
        report(
            "H2 load 1,000 rules",
            await bench("H2 load 1,000", () => modelOf(small)).run(),
        );
        report(
            "H2 load 10,000 rules",
            await bench("H2 load 10,000", () => modelOf(large)).run(),
        );
    });
});
