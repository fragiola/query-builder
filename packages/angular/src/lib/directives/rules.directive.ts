import { computed, Directive, input, type Signal } from "@angular/core";
import { bindPart, has } from "@fragiola/query-builder-angular/internal";

/** What a group's list of children shows. */
export interface RulesState {
    /** the group */
    readonly nodeId: string;
    readonly empty: boolean;
    /** a drag would drop into this group (with `dragAndDrop()`) */
    readonly dropTarget: boolean;
}

/**
 * A group's children (`role="list"`, D8), on the app's element: `<div queryBuilderRules>` inside
 * a `[queryBuilderGroup]`, with a `*queryBuilderChild` template in it that renders each child in
 * its item element. It holds the group's children ids only: an edit inside a child renders none
 * of its siblings (H1, H5). You own the recursion: a child group has its own `queryBuilderRules`.
 */
@Directive({ selector: "[queryBuilderRules]", exportAs: "queryBuilderRules" })
export class QueryBuilderRules {
    /** the group (default: the enclosing `[queryBuilderGroup]`) */
    readonly queryBuilderRules = input<string | undefined>(undefined);

    private readonly part = bindPart(
        "rules",
        () => this.queryBuilderRules(),
        ({ model }, id) => ({
            ids: model.get("group-children-ids-by", { groupId: id }),
        }),
        ([, { ids }]) => ({ "data-empty": ids.length ? undefined : "" }),
    );

    /** @internal the root's context, for the children's template */
    readonly context = this.part.context;

    /** @internal the ids of the group's children, the same array while they are the same */
    readonly ids: Signal<readonly string[]> = computed(
        () => this.part.snapshot()[1].ids,
    );

    /** what the list shows */
    readonly state: Signal<RulesState> = computed(() => {
        const [attributes, { ids }] = this.part.snapshot();
        return {
            nodeId: this.part.nodeId(),
            empty: ids.length === 0,
            dropTarget: has(attributes, "drop-target"),
        };
    });
}
