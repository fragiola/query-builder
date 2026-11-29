import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import {
    type Announcement,
    createQueryBuilderModel,
    QUERY_BUILDER,
} from "@fragiola/query-builder-angular";
import { announcementText } from "../_kit/announce";
import { FIELDS } from "../_kit/fields";
import { NESTED } from "../_kit/queries";
import { GroupBlock } from "./group-block";
import { HELP_ID } from "./help";
import * as styles from "./styles";

// The structure is one tab stop: every rule and group has a `queryBuilderHandle`, and the engine
// keeps a roving focus over them (one handle is `tabindex="0"`, the others `-1`). The arrows,
// Home and End move it; after an add the new node's handle has the focus, after a removal the
// next sibling's. The engine says what happened as data (`(announce)`); the words are the app's
// (`_kit/announce.ts`), in a live region of its own.
@Component({
    selector: "example-keyboard",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER, GroupBlock],
    template: `
        <div [queryBuilderRoot]="model" (announce)="announce($event)" [class]="styles.root">
            <group-block />
            <!-- &ngsp; keeps the space between two keys (Angular drops whitespace-only text) -->
            <div [class]="styles.footer">
                <p [id]="help" [class]="styles.help">
                    Tab to the query's handles, then: <kbd>↑</kbd>&ngsp;<kbd>↓</kbd> previous and next,
                    <kbd>Home</kbd>&ngsp;<kbd>End</kbd> first and last, <kbd>←</kbd> the parent group,
                    <kbd>→</kbd> into a group. Tab again goes on to the controls.
                </p>
                <p role="status" data-testid="announcer" [class]="styles.announcer">{{ message() }}</p>
            </div>
        </div>
    `,
})
export default class Keyboard {
    protected readonly styles = styles;
    protected readonly help = HELP_ID;
    protected readonly model = createQueryBuilderModel(NESTED, {
        fields: FIELDS,
    });
    protected readonly message = signal("");

    protected announce(announcement: Announcement) {
        const text = announcementText(this.model, announcement);
        if (text) this.message.set(text);
    }
}
