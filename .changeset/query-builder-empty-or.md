---
"@fragiola/query-builder": patch
---

**An empty group is no condition:** every formatter leaves out a group with nothing to write (no rules, or every rule muted or skipped), negated or not, whatever its combinator, so an unfinished `or` group no longer empties the result: `formatSql` of `and(age > 3, or())` is `"age" > ?` with `[3]`. An empty query writes the format's match-all (`1 = 1`, `{}`, `true`), with either combinator. An `in` or `notIn` rule with an empty list is left out and reported as `invalid-value`. No formatter writes a constant false any more (`1 = 0`, `{ $nor: [{}] }`, `false`): this changes the meaning of the output for an empty `or`, which matched nothing. Nothing was published to npm yet. `parseSql` reads `1 = 1`, `parseMongoDb` `{}` and `parseJsonLogic` `true` as the empty query (left out inside a group); a constant false is an issue, no longer an empty `or`.
