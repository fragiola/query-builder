// Writes site/docs/api/commands.mdx from the command catalogue, so the reference cannot drift from
// the code: each command's description, its payload and result fields (from its JSON Schemas), an
// example run from code and as JSON. With `--check`, fails instead when the committed page
// differs. Shaped like Calendar's (fragiola/calendar, packages/core/scripts/generate-command-docs.ts),
// same author and licence.
//
// It reads the built package (`dist/index.js` and `dist/command-descriptions.js`). Every example
// runs on a sample query: one the bus refuses fails the script, so the page never shows a payload
// that does not work.
//
//   node packages/core/scripts/generate-command-docs.ts [--check]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

interface JsonSchema {
    readonly type?: string;
    readonly properties?: Record<string, JsonSchema>;
    readonly required?: readonly string[];
    readonly enum?: readonly unknown[];
    readonly items?: JsonSchema;
}

/** A command as `describedCommands(model)` lists it. */
export interface CommandInfo {
    readonly name: string;
    readonly description: string;
    readonly payloadSchema: JsonSchema;
    readonly resultSchema: JsonSchema;
}

interface Model {
    get(key: "commands"): readonly CommandInfo[];
    dispatch(input: unknown): {
        readonly ok: boolean;
        readonly error?: { code: string; message: string; path?: string };
    };
}

const ROOT = join(import.meta.dirname, "../../..");
const OUT = join(ROOT, "site/docs/api/commands.mdx");
const DIST = join(import.meta.dirname, "../dist");

/** The sections of the page, and the commands in each. */
const GROUPS: readonly [title: string, prefix: string][] = [
    ["Rules", "rule."],
    ["Groups", "group."],
    ["Any node", "node."],
    ["Batches", "batch"],
];

/** The sample query every example runs on. */
const SAMPLE = {
    version: 1,
    query: {
        type: "group",
        id: "root",
        combinator: "and",
        rules: [
            {
                type: "rule",
                id: "name",
                field: "name",
                operator: "contains",
                value: "Ada",
            },
            {
                type: "group",
                id: "ages",
                combinator: "or",
                rules: [
                    {
                        type: "rule",
                        id: "age",
                        field: "age",
                        operator: "between",
                        value: [18, 65],
                    },
                ],
            },
        ],
    },
};

const FIELDS = [
    { name: "name", datatype: "text" },
    { name: "age", datatype: "number", valueSources: ["value", "field"] },
    { name: "retired", datatype: "number" },
];

/** Every command's example payload (run on the sample). */
const EXAMPLES: Record<string, unknown> = {
    "rule.add": { groupId: "ages", field: "age", operator: ">=", value: 21 },
    "group.add": { groupId: "root", combinator: "or" },
    "rule.set-field": { ruleId: "name", field: "age" },
    "rule.set-operator": { ruleId: "name", operator: "startsWith" },
    "rule.set-value": { ruleId: "age", value: [21, 60] },
    "rule.set-value-source": { ruleId: "age", valueSource: "field" },
    "group.set-combinator": { groupId: "ages", combinator: "and" },
    "group.set-not": { groupId: "ages", not: true },
    "node.remove": { nodeId: "name" },
    "node.move": { nodeId: "age", to: { groupId: "root", index: 0 } },
    "node.clone": { nodeId: "ages" },
    "node.group": { nodeId: "name", combinator: "or" },
    "group.ungroup": { groupId: "ages" },
    "node.shift": { nodeId: "ages", direction: "up" },
    "node.set-disabled": { nodeId: "ages", disabled: true },
    "node.set-muted": { nodeId: "name", muted: true },
    batch: {
        commands: [
            {
                command: "rule.add",
                payload: { groupId: "root", id: "retired", field: "retired" },
            },
            {
                command: "rule.set-value",
                payload: { ruleId: "retired", value: 67 },
            },
        ],
    },
};

/** A short type for a schema: `string`, `integer`, `"up" \| "down"`, `string[]`, … */
function typeOf(schema: JsonSchema): string {
    if (schema.enum)
        return schema.enum.map((value) => JSON.stringify(value)).join(" | ");
    if (schema.type === "array")
        return `${schema.items ? typeOf(schema.items) : "JSON"}[]`;
    return schema.type ?? "JSON";
}

/** A Markdown table cell: pipes escaped, one line. */
const cell = (text: string) =>
    text.replaceAll("|", "\\|").replace(/\s+/g, " ").trim();

function fieldTable(schema: JsonSchema): string {
    const properties = Object.entries(schema.properties ?? {});
    if (properties.length === 0) return "No fields.";
    const required = new Set(schema.required ?? []);
    return [
        "| field | type | required |",
        "| --- | --- | --- |",
        ...properties.map(
            ([name, field]) =>
                `| \`${name}\` | \`${cell(typeOf(field))}\` | ${required.has(name) ? "yes" : "no"} |`,
        ),
    ].join("\n");
}

function section(command: CommandInfo): string[] {
    const example = EXAMPLES[command.name];
    return [
        `### \`${command.name}\``,
        "",
        command.description,
        "",
        "**Payload**",
        "",
        fieldTable(command.payloadSchema),
        "",
        "**Result**",
        "",
        fieldTable(command.resultSchema),
        "",
        "```ts",
        `model.run("${command.name}", ${JSON.stringify(example)});`,
        `model.dispatch(${JSON.stringify({ command: command.name, payload: example })});`,
        "```",
        "",
    ];
}

/** The page for a catalogue: the commands by section. */
export function renderPage(commands: readonly CommandInfo[]): string {
    const listed = new Set<string>();
    const body = GROUPS.flatMap(([title, prefix]) => {
        const members = commands.filter((command) =>
            prefix.endsWith(".")
                ? command.name.startsWith(prefix)
                : command.name === prefix,
        );
        for (const command of members) listed.add(command.name);
        return members.length === 0
            ? []
            : [`## ${title}`, "", ...members.flatMap(section)];
    });
    const unlisted = commands.filter((command) => !listed.has(command.name));
    if (unlisted.length > 0) {
        throw new Error(
            `no section lists ${unlisted.map((command) => command.name).join(", ")}`,
        );
    }
    return [
        "---",
        "title: Commands",
        "description: Every command of the query builder model, generated from its catalogue.",
        "---",
        "",
        "{/* Generated by packages/core/scripts/generate-command-docs.ts: do not edit by hand. */}",
        "",
        "Every change to a query is a command: `model.run(name, payload)` from code, or",
        "`model.dispatch({ command, payload })` for untrusted JSON. A command never throws on bad",
        "input: it returns `{ ok: true, value }` or `{ ok: false, error: { code, message, path } }`",
        "with the codes `not_found`, `refused`, `vetoed`, `invalid_payload` and `middleware_error`.",
        '`model.get("commands")` lists the same commands with their JSON Schemas, and',
        "`describedCommands(model)` (`@fragiola/query-builder/command-descriptions`) adds these",
        "descriptions: ready to become an assistant's tools.",
        "",
        ...body,
    ].join("\n");
}

async function expectedPage(): Promise<string> {
    const core = (await import(pathToFileURL(join(DIST, "index.js")).href)) as {
        createQueryBuilderModel(json: unknown, options: unknown): Model;
    };
    const { describedCommands } = (await import(
        pathToFileURL(join(DIST, "command-descriptions.js")).href
    )) as { describedCommands(model: Model): CommandInfo[] };
    const make = () => core.createQueryBuilderModel(SAMPLE, { fields: FIELDS });
    const commands = describedCommands(make());
    for (const command of commands) {
        if (!(command.name in EXAMPLES))
            throw new Error(`no example for "${command.name}"`);
        if (!command.description)
            throw new Error(`no description for "${command.name}"`);
        const result = make().dispatch({
            command: command.name,
            payload: EXAMPLES[command.name],
        });
        if (!result.ok) {
            throw new Error(
                `the example of "${command.name}" fails: ${result.error?.code} ${result.error?.path ?? ""} ${result.error?.message}`,
            );
        }
    }
    return renderPage(commands);
}

async function main(check: boolean): Promise<void> {
    const expected = await expectedPage();
    const actual = existsSync(OUT) ? readFileSync(OUT, "utf8") : undefined;
    if (check) {
        if (expected !== actual) {
            console.error(
                "site/docs/api/commands.mdx is out of date: run `pnpm --filter @fragiola/query-builder generate:commands`",
            );
            process.exit(1);
        }
        console.log("check:commands: site/docs/api/commands.mdx is current");
        return;
    }
    mkdirSync(dirname(OUT), { recursive: true });
    writeFileSync(OUT, expected);
    console.log("generate-command-docs: wrote site/docs/api/commands.mdx");
}

// only when run, not when a test imports it
if (import.meta.main) {
    await main(process.argv.includes("--check"));
}
