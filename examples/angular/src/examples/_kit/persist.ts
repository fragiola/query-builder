// Saving and restoring a query, as app code: the package ships no persistence, so where and when
// to save is the app's. The document is `model.get("query-json")` (`{ version: 1, query }`);
// `createQueryBuilderModel` reads it back. Copy this file and change it freely.
import type {
    QueryBuilderModel,
    QueryDocumentJson,
} from "@fragiola/query-builder-angular";
import { validateQuery } from "@fragiola/query-builder-angular";

/**
 * The saved document under `key`, or undefined: nothing saved, storage blocked, bad JSON, or a
 * document the model would refuse (`validateQuery` says why).
 */
export function restoreQuery(key: string): QueryDocumentJson | undefined {
    try {
        const text = window.localStorage.getItem(key);
        if (text === null) return undefined;
        const json: unknown = JSON.parse(text);
        return validateQuery(json).length === 0
            ? (json as QueryDocumentJson)
            : undefined;
    } catch {
        return undefined;
    }
}

/** Saves the model's document under `key` (storage blocked: nothing). */
export function saveQuery(key: string, model: QueryBuilderModel): void {
    try {
        window.localStorage.setItem(
            key,
            JSON.stringify(model.get("query-json")),
        );
    } catch {
        // private mode or a full storage: the query stays on screen, unsaved
    }
}

/** Forgets the saved document under `key`. */
export function forgetQuery(key: string): void {
    try {
        window.localStorage.removeItem(key);
    } catch {
        // storage blocked: nothing was saved
    }
}

/** Saves the model's document under `key` after every commit; returns the unsubscription. */
export function persistQuery(
    key: string,
    model: QueryBuilderModel,
): () => void {
    return model.subscribe(() => saveQuery(key, model));
}
