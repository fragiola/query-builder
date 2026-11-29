// The rule commands: add a rule, set its field (which resets its operator and value), operator,
// value and value source.
import { defaultValueOf, type ResolvedField } from "../config/resolve-fields";
import { frozen } from "../document/load-query";
import type { Rule } from "../document/query-types";
import type { JsonValue } from "../schema/json-schema";
import { id, index, json, obj, oneOf } from "../schema/schema-builders";
import { freeze, insert, replace, withFields } from "../state/store";
import { defineCommand, fail, type ModelCore, ok } from "./define";
import { editable, isFailure, newId, refuse } from "./rules";
import { normalValue, valueProblem } from "./values";

/** The configured field a name gives, or its refusal. */
const fieldOf = (core: ModelCore, name: string) =>
    core.config.fields.get(name) ??
    refuse(`"${name}" is not a field`, "/field");

/** Why a value does not fit its operator, as an `invalid_payload` failure. */
function badValue(core: ModelCore, operator: string, value: JsonValue) {
    const problem = valueProblem(core, operator, value);
    return problem
        ? fail("invalid_payload", `the value ${problem}`, "/value")
        : undefined;
}

/** Why an operator (with its value) does not fit a field. */
const badOperator = (
    core: ModelCore,
    field: ResolvedField,
    operator: string,
    value: JsonValue,
) =>
    field.operators.includes(operator)
        ? badValue(core, operator, value)
        : refuse(`"${operator}" is not an operator of the field`, "/operator");

/** Replaces a rule with some fields changed. */
function edit(
    core: ModelCore,
    rule: Rule,
    fields: Partial<Record<keyof Rule, unknown>>,
) {
    replace(core.store, withFields(rule, fields));
    return ok({ id: rule.id });
}

/** The rule an edit names and its configured field, or why it may not be edited. */
function ruleAndField(core: ModelCore, ruleId: string) {
    const rule = editable(core, ruleId, "rule");
    if (isFailure(rule)) return rule;
    const field = fieldOf(core, rule.field);
    return isFailure(field) ? field : { rule, field };
}

export const ruleAdd = defineCommand({
    name: "rule.add",
    payloadSchema: obj(
        {
            groupId: id(),
            index: index(),
            id: id(),
            field: id(),
            operator: id(),
            value: json(),
        },
        ["index", "id", "field", "operator", "value"],
    ),
    reduce(payload, core) {
        const group = editable(core, payload.groupId, "group");
        const field = fieldOf(
            core,
            payload.field ?? core.config.fieldNames[0] ?? "",
        );
        if (isFailure(group)) return group;
        if (isFailure(field)) return field;
        const operator = payload.operator ?? field.operators[0] ?? "";
        const value =
            payload.value === undefined
                ? defaultValueOf(core.config, field, operator)
                : normalValue(
                      core.config,
                      { field: field.config.name, operator },
                      payload.value,
                  );
        const ruleId = newId(core, payload.id);
        const refused = badOperator(core, field, operator, value);
        if (refused) return refused;
        if (isFailure(ruleId)) return ruleId;
        insert(
            core.store,
            group.id,
            payload.index,
            freeze({
                type: "rule",
                id: ruleId,
                field: field.config.name,
                operator,
                value: frozen(value),
            }),
        );
        return ok({ id: ruleId });
    },
});

export const ruleSetField = defineCommand({
    name: "rule.set-field",
    payloadSchema: obj({ ruleId: id(), field: id() }),
    reduce(payload, core) {
        const rule = editable(core, payload.ruleId, "rule");
        const field = fieldOf(core, payload.field);
        if (isFailure(rule)) return rule;
        if (isFailure(field)) return field;
        const operator = field.operators[0] ?? "";
        return edit(core, rule, {
            field: field.config.name,
            operator,
            value: defaultValueOf(core.config, field, operator),
            valueSource: undefined,
        });
    },
});

export const ruleSetOperator = defineCommand({
    name: "rule.set-operator",
    payloadSchema: obj({ ruleId: id(), operator: id() }),
    reduce(payload, core) {
        const found = ruleAndField(core, payload.ruleId);
        if (isFailure(found)) return found;
        const { rule, field } = found;
        const { operator } = payload;
        // a value the new operator reads (a joined string split) is kept, else its default
        const kept = normalValue(
            core.config,
            { ...rule, operator },
            rule.value,
        );
        const value = valueProblem(core, operator, kept)
            ? defaultValueOf(core.config, field, operator, rule.valueSource)
            : kept;
        return (
            badOperator(core, field, operator, value) ??
            edit(core, rule, { operator, value })
        );
    },
});

export const ruleSetValue = defineCommand({
    name: "rule.set-value",
    payloadSchema: obj({ ruleId: id(), value: json() }),
    reduce(payload, core) {
        const rule = editable(core, payload.ruleId, "rule");
        if (isFailure(rule)) return rule;
        const value = normalValue(core.config, rule, payload.value);
        return (
            badValue(core, rule.operator, value) ??
            edit(core, rule, { value: frozen(value) })
        );
    },
});

export const ruleSetValueSource = defineCommand({
    name: "rule.set-value-source",
    payloadSchema: obj({ ruleId: id(), valueSource: oneOf("value", "field") }),
    reduce(payload, core) {
        const found = ruleAndField(core, payload.ruleId);
        if (isFailure(found)) return found;
        const { rule, field } = found;
        const source = payload.valueSource;
        return field.valueSources.includes(source)
            ? edit(core, rule, {
                  valueSource: source === "value" ? undefined : source,
                  value: defaultValueOf(
                      core.config,
                      field,
                      rule.operator,
                      source,
                  ),
              })
            : refuse(
                  `"${rule.field}" takes no ${source} source`,
                  "/valueSource",
              );
    },
});
