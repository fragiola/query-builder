// A batch: several commands as one atomic step, all or nothing, one event. Each runs through the
// middleware chain, on what the previous ones left.
import type { JsonValue } from "../schema/json-schema";
import { arr, id, json, obj } from "../schema/schema-builders";
import { defineCommand, ok } from "./define";

export const batch = defineCommand({
    name: "batch",
    payloadSchema: obj(
        {
            commands: arr(obj({ command: id(), payload: json() }, ["command"])),
        },
        ["commands"],
    ),
    resultSchema: obj({ results: arr(json()) }, ["results"]),
    reduce(payload, core) {
        const results: JsonValue[] = [];
        for (const [
            i,
            { command, payload: inner },
        ] of payload.commands.entries()) {
            const result = core.runInner(command, inner, `/commands/${i}`);
            if (!result.ok) return result;
            results.push(result.value as JsonValue);
        }
        return ok({ results });
    },
});
