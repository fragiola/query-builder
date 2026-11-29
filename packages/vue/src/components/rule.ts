import { provide } from "vue";
import { useNodeId } from "../composables/internal";
import { type RuleState, useRule } from "../composables/use-rule";
import { NodeKey } from "../context";
import {
    definePrimitive,
    type PrimitiveProps,
    type QueryBuilderComponent,
    type SlotFunction,
} from "../utils/primitive";
import { type RenderSlot, renderElement } from "../utils/render";

/** The props of `QueryBuilder.Rule`. */
export interface RuleProps extends PrimitiveProps {
    /** the rule, as `QueryBuilder.Rules` gives it (`child.id`; default: the enclosing item's) */
    nodeId?: string | undefined;
}

/** The slots of `QueryBuilder.Rule`. */
export interface RuleSlots extends RenderSlot<RuleState> {
    /** its handle and the app's controls (`useRuleField`, `useRuleValue`, …) */
    default?: SlotFunction<RuleState>;
}

/**
 * A rule: its state in `data-*` (`data-disabled`, `data-muted`, `data-invalid`) and its place in
 * `data-query-builder-path`. It renders no control: the field, operator, value and value source
 * are the app's elements with their composables (D10), which read the rule from here.
 */
export const Rule: QueryBuilderComponent<RuleProps, RuleSlots> =
    definePrimitive<RuleProps, RuleSlots>(
        "Rule",
        ["nodeId", "as"],
        (props, { attrs, slots }) => {
            // the node the parts inside belong to: from the props alone, never the node's state
            const nodeId = useNodeId(() => props.nodeId);
            provide(NodeKey, nodeId);
            const { state, props: attributes } = useRule(nodeId);
            return () =>
                renderElement({
                    tag: "div",
                    as: props.as,
                    attrs,
                    render: slots.render,
                    state: state.value,
                    props: attributes.value,
                    children: () => slots.default?.(state.value),
                });
        },
    );
