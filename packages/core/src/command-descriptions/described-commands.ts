import type { CommandName } from "../commands/command-types";
import type { CommandSchemas } from "../state/queries";
import { commandDescriptions } from "./command-descriptions";

/** A command as an assistant reads it to choose a tool: its name, description and JSON Schemas. */
export interface CommandInfo extends CommandSchemas {
    readonly description: string;
}

/**
 * The model's commands (`model.get("commands")`) with their descriptions: the tool definitions an
 * assistant, a remote client or the generated reference reads.
 */
export function describedCommands(model: {
    get(key: "commands"): readonly CommandSchemas[];
}): CommandInfo[] {
    return model.get("commands").map((command) => ({
        ...command,
        description: commandDescriptions[command.name as CommandName] ?? "",
    }));
}
