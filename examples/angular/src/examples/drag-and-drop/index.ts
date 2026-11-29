import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import {
    type Announcement,
    createQueryBuilderModel,
    QUERY_BUILDER,
} from "@fragiola/query-builder-angular";
import { dragAndDrop } from "@fragiola/query-builder-angular/drag-and-drop";
import { announcementText } from "../_kit/announce";
import { FIELDS } from "../_kit/fields";
import { NESTED } from "../_kit/queries";
import { GroupBlock } from "./group-block";
import { HELP_ID } from "./help";
import * as styles from "./styles";

// A feature, installed once on the root: `dragAndDrop()` makes every `queryBuilderHandle` a drag
// handle, for the pointer and the keyboard (Space grabs, the arrows move, Enter drops, Escape
// cancels). While a drag targets a node, its `*queryBuilderDropIndicator` element is there with
// `data-position` (`before`, `after`, `inside`) for the styles; the dragged node's parts carry
// `data-dragging`. Nothing changes in the model until the drop, which is one `node.move`.
const FEATURES = [dragAndDrop()];

@Component({
    selector: "example-drag-and-drop",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER, GroupBlock],
    template: `
        <div [queryBuilderRoot]="model" [features]="features" (announce)="announce($event)" [class]="styles.root">
            <group-block />
            <div [class]="styles.footer">
                <p [id]="help" [class]="styles.help">Drag a handle, or focus it and press <kbd>Space</kbd> to grab, <kbd>↑</kbd> <kbd>↓</kbd> to move, <kbd>Enter</kbd> to drop, <kbd>Escape</kbd> to cancel.</p>
                <p role="status" data-testid="announcer" [class]="styles.announcer">{{ message() }}</p>
            </div>
        </div>
    `,
})
export default class DragAndDrop {
    protected readonly styles = styles;
    protected readonly features = FEATURES;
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
