---
"@fragiola/query-builder": patch
---

A multi-value rule whose value is a comma-joined string (`between` `"1,5"`, `in` `"a, b ,c"`, as older documents and other tools store it) is read as its list: the model splits it, trims each part and types it by the field's datatype (`"1,5"` on a number field is `[1, 5]`, and valid) at load and in `rule.add`, `rule.set-value` (so `dispatch`) and `rule.set-operator`, and every formatter writes it like its array form (`formatSql` of a `between` `"1,5"` is `BETWEEN ? AND ?` with `[1, 5]`). `rule.set-value` no longer refuses `"1,5"` for a `between`; a string that is not exactly two bounds (`"1 and 5"`) is still refused, and still invalid in a loaded document. `get("query-json")` of such a document gives the arrays. The separator is a comma only: store a text bound that holds a comma as an array.
