// Type fixtures (compiled by `pnpm typecheck`, never run): the verbs are typed by their keys and
// by the app's registry, and `@ts-expect-error` marks what must not compile.
import {
    createQueryBuilderModel,
    type QueryBuilderModel,
} from "../../src/index";

interface Types {
    readonly field: "name" | "age";
    readonly operator: "=" | "between";
    readonly combinator: "and" | "or";
}

declare const model: QueryBuilderModel<Types>;

export function fixtures() {
    model.run("rule.add", { groupId: "root", field: "age" });
    // @ts-expect-error: a field the registry does not have
    model.run("rule.add", { groupId: "root", field: "zip" });
    // @ts-expect-error: an unknown command
    model.run("rule.explode", {});
    // @ts-expect-error: a missing id
    model.run("node.remove", {});
    model.run("node.move", { nodeId: "a", to: { groupId: "b", index: 0 } });
    // @ts-expect-error: `to` is a placement
    model.run("node.move", { nodeId: "a", to: "b" });
    model.run("group.set-combinator", { groupId: "root", combinator: "or" });
    // @ts-expect-error: a combinator the registry does not have
    model.run("group.set-combinator", { groupId: "root", combinator: "xor" });

    const added = model.run("rule.add", { groupId: "root" });
    if (added.ok) added.value.id satisfies string;
    else
        added.error.code satisfies
            | "not_found"
            | "refused"
            | "vetoed"
            | "invalid_payload"
            | "middleware_error";

    model.get("query").combinator satisfies "and" | "or";
    model.get("query-json").version satisfies 1;
    model.get("node-by", { id: "a" })?.id satisfies string | undefined;
    model.get("rule-controls-by", { ruleId: "a" })?.field.value satisfies
        | "name"
        | "age"
        | undefined;
    model.get("group-children-ids-by", {
        groupId: "a",
    }) satisfies readonly string[];
    // @ts-expect-error: node-by takes an id
    model.get("node-by");
    // @ts-expect-error: query takes no payload
    model.get("query", { id: "a" });
    // @ts-expect-error: an unknown key
    model.get("nodes");
    model.is("node-disabled", { nodeId: "a" }) satisfies boolean;
    model.is("query-valid");
    // @ts-expect-error: node-muted takes a node id
    model.is("node-muted", { id: "a" });

    model.use((ctx, next) => {
        if (ctx.command === "rule.set-value")
            ctx.payload.ruleId satisfies string;
        if (ctx.command === "node.move") ctx.payload.to.index satisfies number;
        return next();
    });
    model.subscribe((event) => {
        event.after.rules satisfies readonly unknown[];
    });

    createQueryBuilderModel<Types>(
        { version: 1, query: { type: "group", combinator: "and", rules: [] } },
        { fields: [{ name: "age", datatype: "number" }] },
    );
    createQueryBuilderModel<Types>(
        { version: 1, query: { type: "group", combinator: "and", rules: [] } },
        // @ts-expect-error: a field name the registry does not have
        { fields: [{ name: "zip" }] },
    );
}
