import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import {
    createQueryBuilderModel,
    QUERY_BUILDER,
} from "@fragiola/query-builder-angular";
import { LucideUpload } from "@lucide/angular";
import { Button } from "#/components/atoms/clickable";
import { Textarea } from "#/components/atoms/fields";
import { FIELD_PARTS } from "#/components/ui/field";
import { SIMPLE } from "../_kit/queries";
import { GroupBlock } from "./group-block";
import { loadSql, OPTIONS, type Outcome, SAMPLE } from "./load-sql";
import * as styles from "./styles";

// A SQL WHERE clause read into a query. `parseSql(text)` gives `{ query, issues }`: a document
// (`{ version: 1, query }`, no ids: the model makes them) or the issues that stopped it, each with
// its offset in the text, never a throw. The model is the app's: loading creates a new one from
// the document, and the same root renders it (a new model identity is a new query builder: every
// part reads it in place, so the Load button keeps its focus).
@Component({
    selector: "example-import-sql",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        QUERY_BUILDER,
        Button,
        LucideUpload,
        Textarea,
        FIELD_PARTS,
        GroupBlock,
    ],
    template: `
        @let result = outcome();
        <div [queryBuilderRoot]="model()" [class]="styles.root">
            <form aria-label="Import SQL" [class]="styles.form" (submit)="$event.preventDefault(); load()">
                <div kitField>
                    <label kitFieldLabel>SQL WHERE clause</label>
                    <div kitFieldRow>
                        <div kitFieldBody>
                            <textarea kitTextarea rows="3" spellcheck="false" [(value)]="text"
                                [class]="styles.textarea"></textarea>
                        </div>
                    </div>
                </div>
                <div [class]="styles.actions">
                    <button kitButton type="submit" size="sm">
                        <svg lucideUpload aria-hidden="true"></svg>
                        Load
                    </button>
                    <p role="status" [class]="styles.status">{{ result.model ? "Loaded " + result.loaded + "." : "" }}</p>
                </div>
                @if (result.issues.length > 0) {
                    <div role="alert" [class]="styles.issues">
                        <p [class]="styles.issuesTitle">Not loaded:</p>
                        <ul data-testid="issues" [class]="styles.list">
                            @for (issue of result.issues; track issue.at + ":" + issue.message) {
                                <li>{{ issue.message }}@if (isOffset(issue.at)) {, at character {{ issue.at + 1 }}: <code [class]="styles.excerpt">{{ excerpt(issue.at) }}</code>} @else if (issue.at) {, at {{ issue.at }}}</li>
                            }
                        </ul>
                    </div>
                }
            </form>
            <group-block />
        </div>
    `,
})
export default class ImportSql {
    protected readonly styles = styles;
    protected readonly model = signal(createQueryBuilderModel(SIMPLE, OPTIONS));
    protected readonly text = signal(SAMPLE);
    protected readonly outcome = signal<Outcome>({ issues: [] });

    protected load() {
        const next = loadSql(this.text());
        this.outcome.set(next);
        if (next.model) this.model.set(next.model);
    }

    protected isOffset(at: number | string | undefined): at is number {
        return typeof at === "number";
    }

    protected excerpt(at: number) {
        return this.text().slice(at, at + 16) || "the end";
    }
}
