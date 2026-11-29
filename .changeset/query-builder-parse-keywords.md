---
"@fragiola/query-builder": patch
---

`parseSql` no longer reads an unquoted keyword (`AND`, `OR`, `NOT`, `IN`, `BETWEEN`, `LIKE`, `IS`, `ESCAPE`) as a column: `age > AND` is an issue ("expected a value"), not a comparison with a field named `AND`. A quoted one (`"and"`) is still a column.
