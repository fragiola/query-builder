---
"@fragiola/query-builder": patch
---

**A change of meaning for an empty `or`:** `formatSql` and `formatMongoDb` wrote it as match-all, and now write it as its identity, false, like JsonLogic and CEL: `1 = 0` in SQL and `{ $nor: [{}] }` in MongoDB (they wrote `1 = 1` and `{}`, matching every row). A negated empty `or` is `NOT (1 = 0)` and `{ $nor: [{ $nor: [{}] }] }`; an empty `and` is unchanged.
