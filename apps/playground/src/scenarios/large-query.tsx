// A query of 1,000 rules in 10 groups, with drag and drop: what typing, the keyboard and a drag
// feel like on a large query (H1, H5, H6). Unstyled on purpose: it measures the library, not a
// look. `data-testid="renders"` counts the value controls' renders.
import {
    createQueryBuilderModel,
    QueryBuilder,
    type QueryBuilderChild,
    type QueryDocumentJson,
    useRuleValue,
} from "@fragiola/query-builder-react";
import {
    DropIndicator,
    dragAndDrop,
} from "@fragiola/query-builder-react/drag-and-drop";
import { useState } from "react";

export const title = "1,000 rules";

const FEATURES = [dragAndDrop()];
const FIELDS = [{ name: "name", datatype: "text" as const }];

/** `groups` groups of `each` rules under the root. */
export function largeQuery(groups = 10, each = 100): QueryDocumentJson {
    return {
        version: 1,
        query: {
            type: "group",
            id: "root",
            combinator: "and",
            rules: Array.from({ length: groups }, (_, g) => ({
                type: "group" as const,
                id: `g${g}`,
                combinator: "or",
                rules: Array.from({ length: each }, (_, r) => ({
                    type: "rule" as const,
                    id: `g${g}r${r}`,
                    field: "name",
                    operator: "=",
                    value: `value ${g}.${r}`,
                })),
            })),
        },
    };
}

const counter = { renders: 0 };

function Value() {
    const { props, state, set } = useRuleValue();
    counter.renders++;
    return (
        <input
            {...props}
            aria-label="Value"
            value={String(state.value)}
            onChange={(event) => set(event.target.value)}
        />
    );
}

function renderChild(child: QueryBuilderChild) {
    return child.type === "group" ? (
        <QueryBuilder.Group
            nodeId={child.id}
            aria-label={`Group ${child.id}`}
            style={{ paddingInlineStart: 16 }}
        >
            <QueryBuilder.Handle aria-label={`Group ${child.id}`}>
                ⋮
            </QueryBuilder.Handle>
            <QueryBuilder.Rules>{renderChild}</QueryBuilder.Rules>
        </QueryBuilder.Group>
    ) : (
        <QueryBuilder.Rule nodeId={child.id}>
            <QueryBuilder.Handle aria-label={`Rule ${child.id}`}>
                ⋮
            </QueryBuilder.Handle>
            <Value />
            <DropIndicator style={{ height: 2, background: "currentColor" }} />
        </QueryBuilder.Rule>
    );
}

export default function LargeQuery() {
    const [model] = useState(() =>
        createQueryBuilderModel(largeQuery(), { fields: FIELDS }),
    );
    const [renders, setRenders] = useState(0);
    return (
        <div style={{ padding: 16 }}>
            <button type="button" onClick={() => setRenders(counter.renders)}>
                Count renders
            </button>
            <output data-testid="renders">{renders}</output>
            <QueryBuilder.Root model={model} features={FEATURES}>
                <QueryBuilder.Group aria-label="Query">
                    <QueryBuilder.Handle aria-label="Query">
                        ⋮
                    </QueryBuilder.Handle>
                    <QueryBuilder.Rules>{renderChild}</QueryBuilder.Rules>
                </QueryBuilder.Group>
            </QueryBuilder.Root>
        </div>
    );
}
