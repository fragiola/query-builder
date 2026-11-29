---
"@fragiola/query-builder": minor
---

Formatters and parsers on their own subpaths, pure and zero-dependency: `formatSql` (`/format/sql`, parameterized by default, five dialects, only configured fields, `LIKE … ESCAPE`), `formatMongoDb`, `formatJsonLogic` and `formatCel`, and `parseSql`, `parseJsonLogic` and `parseMongoDb`, each skipping or reporting what it cannot write or read instead of throwing.
