// A feature (`../guidelines/architecture/features.md`): a plain object made by a factory on its own
// subpath, set up once per engine with the engine's kit. What it contributes: engine actions and
// reads (typed into the engine's verbs by the features installed), a say in the keys and the
// pointer presses on the structure, and attributes on the parts.
import type { CommandResult } from "../commands/command-types";
import type { Announcement } from "../engine/engine-types";
import type { QueryBuilderModel } from "../model/query-builder-model";
import type { PartName } from "../parts/part-attributes";

/** What the engine lends a feature, read at the event (never a snapshot). */
export interface EngineKit {
    readonly model: QueryBuilderModel;
    /** the root element while attached */
    root(): HTMLElement | undefined;
    /** the ids of every node, in document order */
    order(): string[];
    /** focuses a node's handle (now, or after the adapter's next render) */
    focus(nodeId: string): void;
    /** tells the adapters the view changed (they read their parts again) */
    changed(): void;
    announce(announcement: Announcement): void;
}

/** What a feature gives one engine. */
export interface FeatureParts {
    /** each action runs, or with `dry` only says what it would do */
    readonly run?: Readonly<
        Record<string, (payload: never, dry: boolean) => CommandResult>
    >;
    readonly get?: Readonly<Record<string, (payload: never) => unknown>>;
    /** a key on a node's handle: `true` when the feature took it */
    keydown?(event: KeyboardEvent, nodeId: string): boolean;
    /** adds its state to a part's attributes */
    attributes?(
        part: PartName,
        nodeId: string | undefined,
        attributes: Record<string, string | number | undefined>,
    ): void;
    /** the root element attached; returns what undoes it */
    attach?(root: HTMLElement): () => void;
}

/**
 * A feature: its factory name, its setup, and the types of the engine keys it adds (`Run` maps an
 * action to its payload, `Get` a read to its payload and result): types only, no bytes.
 */
export interface Feature<
    Run extends object = object,
    Get extends object = object,
> {
    readonly name: string;
    setup(kit: EngineKit): FeatureParts;
    /** type only */
    readonly types?: { readonly run: Run; readonly get: Get };
}

/** Any feature. */
export type AnyFeature = Feature<object, object>;
