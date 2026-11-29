// The example's query: already three levels of groups deep (the root, "plans", "teams"), the most
// this model allows.
import type { QueryDocumentJson } from "@fragiola/query-builder-angular";

export const DEEP: QueryDocumentJson = {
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
                        type: "group",
                        id: "teams",
                        combinator: "and",
                        rules: [
                            {
                                type: "rule",
                                id: "team",
                                field: "plan",
                                operator: "=",
                                value: "team",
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
                ],
            },
        ],
    },
};
