// The tests' query builder, as packages/react's and packages/vue's: an app's assembly of the
// directives, in OnPush standalone components (as an Angular 22 app's are). Every component counts
// its renders (`{{ seen("Name") }}` runs once per refresh of its template), so a render count tells
// them apart.
import {
    ApplicationRef,
    ChangeDetectionStrategy,
    Component,
    input,
    type Type,
} from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import {
    type AnyFeature,
    createQueryBuilderModel,
    type FieldConfig,
    type QueryBuilderModel,
    type QueryDocumentJson,
} from "@fragiola/query-builder";
import { DropIndicator } from "../drag-and-drop/public-api";
import {
    injectGroup,
    injectQueryBuilder,
    QUERY_BUILDER,
} from "../src/public-api";

export const FIELDS: readonly FieldConfig[] = [
    // an empty name is invalid (D4: validation is data, never a block)
    { name: "name", datatype: "text", validator: (rule) => rule.value !== "" },
    { name: "age", datatype: "number", valueSources: ["value", "field"] },
    { name: "member", datatype: "boolean" },
    {
        name: "country",
        datatype: "select",
        values: [{ value: "pt" }, { value: "br" }],
    },
];

/** A root with two rules and a group of one: r1, r2, g1 (r3). */
export const SMALL: QueryDocumentJson = {
    version: 1,
    query: {
        type: "group",
        id: "root",
        combinator: "and",
        rules: [
            {
                type: "rule",
                id: "r1",
                field: "name",
                operator: "=",
                value: "Ada",
            },
            { type: "rule", id: "r2", field: "age", operator: ">", value: 30 },
            {
                type: "group",
                id: "g1",
                combinator: "or",
                rules: [
                    {
                        type: "rule",
                        id: "r3",
                        field: "member",
                        operator: "=",
                        value: true,
                    },
                ],
            },
        ],
    },
};

/** A model of `json` (default: the small query), its new ids from a counter. */
export function modelOf(json: QueryDocumentJson = SMALL): QueryBuilderModel {
    let next = 0;
    return createQueryBuilderModel(json, {
        fields: FIELDS,
        createId: () => `new${++next}`,
    });
}

/** A flat query of `count` rules (`r0`, `r1`, …). */
export function flat(count: number): QueryDocumentJson {
    return {
        version: 1,
        query: {
            type: "group",
            id: "root",
            combinator: "and",
            rules: Array.from({ length: count }, (_, index) => ({
                type: "rule" as const,
                id: `r${index}`,
                field: "name",
                operator: "=",
                value: `v${index}`,
            })),
        },
    };
}

/** The renders of each component since the last `countRenders`, by name. */
const renders = new Map<string, number>();

/** Counts one render of `name`: a template calls it in a text binding (it renders nothing). */
export function seen(name: string): string {
    renders.set(name, (renders.get(name) ?? 0) + 1);
    return "";
}

@Component({
    selector: "field-select",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER],
    template: `{{ seen("FieldSelect") }}<select aria-label="Field" queryBuilderField #c="queryBuilderField"
        (change)="c.set($any($event.target).value)">
        @for (field of c.state().fields; track field) {
            <option [value]="field" [selected]="field === c.state().field">{{ field }}</option>
        }
    </select>`,
})
export class FieldSelect {
    protected readonly seen = seen;
}

@Component({
    selector: "operator-select",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER],
    template: `{{ seen("OperatorSelect") }}<select aria-label="Operator" queryBuilderOperator #c="queryBuilderOperator"
        (change)="c.set($any($event.target).value)">
        @for (operator of c.state().operators; track operator) {
            <option [value]="operator" [selected]="operator === c.state().operator">{{ operator }}</option>
        }
    </select>`,
})
export class OperatorSelect {
    protected readonly seen = seen;
}

@Component({
    selector: "value-input",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER],
    template: `{{ seen("ValueInput") }}<input aria-label="Value" queryBuilderValue #c="queryBuilderValue"
        [value]="c.state().value ?? ''" (input)="c.set($any($event.target).value)" />`,
})
export class ValueInput {
    protected readonly seen = seen;
}

@Component({
    selector: "app-rule",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        QUERY_BUILDER,
        DropIndicator,
        FieldSelect,
        OperatorSelect,
        ValueInput,
    ],
    template: `{{ seen("AppRule") }}<div [queryBuilderRule]="nodeId()">
        <button queryBuilderHandle aria-label="Rule"></button>
        <field-select /><operator-select /><value-input />
        <div *queryBuilderDropIndicator></div>
    </div>`,
})
export class AppRule {
    readonly nodeId = input<string>();
    protected readonly seen = seen;
}

/** The app's empty state: a message and an action (inside `*queryBuilderEmpty`). */
@Component({
    selector: "app-empty",
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `{{ seen("AppEmpty") }}No rules. <button type="button" (click)="add()">Add rule</button>`,
})
export class AppEmpty {
    private readonly qb = injectQueryBuilder();
    private readonly group = injectGroup();
    protected readonly seen = seen;

    protected add() {
        this.qb.model().run("rule.add", { groupId: this.group.state().nodeId });
    }
}

@Component({
    selector: "app-group",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER, DropIndicator, AppRule, AppEmpty],
    template: `{{ seen("AppGroup") }}<div [queryBuilderGroup]="nodeId()" aria-label="Group">
        <button queryBuilderHandle aria-label="Group"></button>
        <button queryBuilderCombinator>Combinator</button>
        <button queryBuilderNot>Not</button>
        <div queryBuilderRules>
            <div *queryBuilderChild="let child" [queryBuilderItem]="child">
                @if (child.type === "group") {
                    <app-group [nodeId]="child.id" />
                } @else {
                    <app-rule [nodeId]="child.id" />
                }
            </div>
        </div>
        <p *queryBuilderEmpty><app-empty /></p>
        <div *queryBuilderDropIndicator></div>
    </div>`,
})
export class AppGroup {
    readonly nodeId = input<string>();
    protected readonly seen = seen;
}

@Component({
    selector: "test-app",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER, AppGroup],
    template: `<div [queryBuilderRoot]="model()" [features]="features()"><app-group /></div>`,
})
export class App {
    readonly model = input.required<QueryBuilderModel>();
    readonly features = input<readonly AnyFeature[]>();
}

/** Renders `component` (default: the app) with its inputs, and waits for it to be stable. */
export async function mountApp<C = App>(
    inputs: Record<string, unknown>,
    component: Type<C> = App as unknown as Type<C>,
): Promise<ComponentFixture<C>> {
    const fixture = TestBed.createComponent(component);
    for (const [name, value] of Object.entries(inputs)) {
        fixture.componentRef.setInput(name, value);
    }
    await fixture.whenStable();
    return fixture;
}

/** Runs the queued microtasks: what the root renders before the next task. */
export async function microtasks(): Promise<void> {
    for (let i = 0; i < 5; i++) await Promise.resolve();
}

/** Waits for what a change renders: the root's microtask, then Angular's own scheduling. */
export async function settle(): Promise<void> {
    await microtasks();
    await TestBed.inject(ApplicationRef).whenStable();
}

/** Counts the components rendered for `run`, its renders included, by name. */
export async function countRenders(
    run: () => Promise<void> | void,
): Promise<Record<string, number>> {
    renders.clear();
    await run();
    await settle();
    const counted = Object.fromEntries(renders);
    renders.clear();
    return counted;
}

/** A part's element of a node. */
export function part(name: string, nodeId?: string): HTMLElement {
    const selector = `[data-query-builder-part="${name}"]${nodeId === undefined ? "" : `[data-node-id="${nodeId}"]`}`;
    const element = document.querySelector<HTMLElement>(selector);
    if (!element) throw new Error(`no ${selector}`);
    return element;
}
