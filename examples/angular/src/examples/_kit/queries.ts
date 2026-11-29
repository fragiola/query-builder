// The demo's queries, as documents (`{ version: 1, query }`): what an app loads from its storage
// or its server. Ids are left out where the model may make them. Copy this file and change it
// freely.
import type { QueryDocumentJson } from "@fragiola/query-builder-angular";

/** Two rules joined by AND. */
export const SIMPLE: QueryDocumentJson = {
    version: 1,
    query: {
        type: "group",
        id: "root",
        combinator: "and",
        rules: [
            {
                type: "rule",
                id: "first-name",
                field: "firstName",
                operator: "startsWith",
                value: "Ad",
            },
            {
                type: "rule",
                id: "age",
                field: "age",
                operator: ">=",
                value: 18,
            },
        ],
    },
};

/** Rules and a nested OR group. */
export const NESTED: QueryDocumentJson = {
    version: 1,
    query: {
        type: "group",
        id: "root",
        combinator: "and",
        rules: [
            {
                type: "rule",
                id: "member",
                field: "isMember",
                operator: "=",
                value: true,
            },
            {
                type: "group",
                id: "plans",
                combinator: "or",
                rules: [
                    {
                        type: "rule",
                        id: "pro",
                        field: "plan",
                        operator: "=",
                        value: "pro",
                    },
                    {
                        type: "rule",
                        id: "team",
                        field: "plan",
                        operator: "=",
                        value: "team",
                    },
                ],
            },
            {
                type: "rule",
                id: "age",
                field: "age",
                operator: "between",
                value: [18, 65],
            },
        ],
    },
};
