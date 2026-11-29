---
"@fragiola/query-builder": patch
---

`formatSql` and `formatMongoDb` write an empty `or` group as its identity, false, like JsonLogic and CEL: `1 = 0` in SQL and `{ $nor: [{}] }` in MongoDB (they wrote match-all, `1 = 1` and `{}`). A negated empty `or` is `NOT (1 = 0)` and `{ $nor: [{ $nor: [{}] }] }`; an empty `and` is unchanged.
