// The rule commands: add a rule, set its field (which resets its operator and value), operator,
// value and value source.
import type { ResolvedField } from "../config/resolve-fields";
import { frozen } from "../document/load-query";
import type { Rule } from "../document/query-types";
import type { JsonValue } from "../schema/json-schema";
import { id, index, json, obj, oneOf } from "../schema/schema-builders";
import { insert, replace, withFields } from "../state/store";
import { defineCommand, fail, type ModelCore, nodeResult, ok } from "./define";
import { editable, isFailure, newId, refuse } from "./rules";
import { startValue, valueProblem } from "./values";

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
        : refuse(
              `"${operator}" is not an operator of "${field.config.name}"`,
              "/operator",
          );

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
        ["groupId"],
    ),
    resultSchema: nodeResult,
    reduce(payload, core) {
        const group = editable(core, payload.groupId, "group");
        const field = fieldOf(
            core,
            payload.field ?? core.config.fieldNames[0] ?? "",
        );
        if (isFailure(group)) return group;
        if (isFailure(field)) return field;
        const operator = payload.operator ?? field.operators[0] ?? "";
        const value = payload.value ?? startValue(core, field, operator);
        const ruleId = newId(core, payload.id);
        const refused = badOperator(core, field, operator, value);
        if (refused) return refused;
        if (isFailure(ruleId)) return ruleId;
        insert(
            core.store,
            group.id,
            payload.index,
            Object.freeze({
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
    payloadSchema: obj({ ruleId: id(), field: id() }, ["ruleId", "field"]),
    resultSchema: nodeResult,
    reduce(payload, core) {
        const rule = editable(core, payload.ruleId, "rule");
        const field = fieldOf(core, payload.field);
        if (isFailure(rule)) return rule;
        if (isFailure(field)) return field;
        const operator = field.operators[0] ?? "";
        return edit(core, rule, {
            field: field.config.name,
            operator,
            value: startValue(core, field, operator),
            valueSource: undefined,
        });
    },
});

export const ruleSetOperator = defineCommand({
    name: "rule.set-operator",
    payloadSchema: obj({ ruleId: id(), operator: id() }, [
        "ruleId",
        "operator",
    ]),
    resultSchema: nodeResult,
    reduce(payload, core) {
        const found = ruleAndField(core, payload.ruleId);
        if (isFailure(found)) return found;
        const { rule, field } = found;
        const { operator } = payload;
        const value = valueProblem(core, operator, rule.value)
            ? startValue(core, field, operator, rule.valueSource)
            : rule.value;
        return (
            badOperator(core, field, operator, value) ??
            edit(core, rule, { operator, value })
        );
    },
});

export const ruleSetValue = defineCommand({
    name: "rule.set-value",
    payloadSchema: obj({ ruleId: id(), value: json() }, ["ruleId", "value"]),
    resultSchema: nodeResult,
    reduce(payload, core) {
        const rule = editable(core, payload.ruleId, "rule");
        if (isFailure(rule)) return rule;
        return (
            badValue(core, rule.operator, payload.value) ??
            edit(core, rule, { value: frozen(payload.value) })
        );
    },
});

export const ruleSetValueSource = defineCommand({
    name: "rule.set-value-source",
    payloadSchema: obj({ ruleId: id(), valueSource: oneOf("value", "field") }, [
        "ruleId",
        "valueSource",
    ]),
    resultSchema: nodeResult,
    reduce(payload, core) {
        const found = ruleAndField(core, payload.ruleId);
        if (isFailure(found)) return found;
        const { rule, field } = found;
        const source = payload.valueSource;
        return field.valueSources.includes(source)
            ? edit(core, rule, {
                  valueSource: source === "value" ? undefined : source,
                  value: startValue(core, field, rule.operator, source),
              })
            : refuse(
                  `"${rule.field}" takes no ${source} source`,
                  "/valueSource",
              );
    },
});
