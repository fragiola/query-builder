import {
    ChangeDetectionStrategy,
    Component,
    effect,
    signal,
} from "@angular/core";
import {
    createQueryBuilderModel,
    QUERY_BUILDER,
    type QueryDocumentJson,
} from "@fragiola/query-builder-angular";
import { LucideRotateCcw } from "@lucide/angular";
import { Button } from "#/components/atoms/clickable";
import { FIELDS } from "../_kit/fields";
import { forgetQuery, persistQuery, restoreQuery } from "../_kit/persist";
import { SIMPLE } from "../_kit/queries";
import { GroupBlock } from "./group-block";
import { JsonView } from "./json-view";
import * as styles from "./styles";

// The model is the app's: there is no `query` binding to control. The app creates the model from
// the saved document (or its default), saves the document after every commit (`model.subscribe`,
// in `persistQuery`), and shows it as JSON. A reset forgets the saved document and creates a new
// model from the default: the root reads it, and every part shows the new query in place.
const STORAGE_KEY = "fragiola-query-builder:controlled-and-persistence";

const create = (json: QueryDocumentJson) =>
    createQueryBuilderModel(json, { fields: FIELDS });

@Component({
    selector: "example-controlled-and-persistence",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER, Button, LucideRotateCcw, GroupBlock, JsonView],
    template: `
        <div [queryBuilderRoot]="model()" [class]="styles.root">
            <div [class]="styles.toolbar">
                <span [class]="styles.hint">Saved in this browser on every change: reload the page to get it back.</span>
                <button kitButton variant="outline" size="sm" (click)="reset()">
                    <svg lucideRotateCcw aria-hidden="true"></svg>
                    Reset
                </button>
            </div>
            <group-block />
            <json-view />
        </div>
    `,
})
export default class ControlledAndPersistence {
    protected readonly styles = styles;
    protected readonly model = signal(
        create(restoreQuery(STORAGE_KEY) ?? SIMPLE),
    );

    constructor() {
        // every commit of this model is saved; a new model (the reset) is saved from then on
        effect((onCleanup) =>
            onCleanup(persistQuery(STORAGE_KEY, this.model())),
        );
    }

    protected reset() {
        forgetQuery(STORAGE_KEY);
        this.model.set(create(SIMPLE));
    }
}
