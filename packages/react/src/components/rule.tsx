import type * as React from "react";
import { NodeContext } from "../context";
import { type RuleState, useRule } from "../hooks/use-rule";
import { type DivPrimitiveProps, useRenderElement } from "../utils/use-render";

/** The props of `QueryBuilder.Rule`. */
export interface RuleProps extends DivPrimitiveProps<RuleState> {
    /** the rule, as `QueryBuilder.Rules` gives it (`child.id`) */
    nodeId: string;
    /** its handle and the app's controls (`useRuleField`, `useRuleValue`, …) */
    children?: React.ReactNode;
}

/**
 * A rule: its state in `data-*` (`data-disabled`, `data-muted`, `data-invalid`) and its place in
 * `data-query-builder-path`. It renders no control: the field, operator, value and value source
 * are the app's elements with their part hooks (D10), which read the rule from here.
 */
export function Rule(props: RuleProps) {
    const { nodeId, children, ...rest } = props;
    const { state, props: attributes } = useRule(nodeId);
    const element = useRenderElement("div", rest, {
        state,
        props: { ...attributes, children },
    });
    return (
        <NodeContext.Provider value={nodeId}>{element}</NodeContext.Provider>
    );
}
