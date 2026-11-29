import { ChangeDetectionStrategy, Component } from "@angular/core";
import {
    createQueryBuilderModel,
    QUERY_BUILDER,
} from "@fragiola/query-builder-angular";
import { FIELDS } from "../_kit/fields";
import { NESTED } from "../_kit/queries";
import { FormatsPanel } from "./formats-panel";
import { GroupBlock } from "./group-block";
import * as styles from "./styles";

// One query, three targets, each formatter on its own subpath (an app bundles only the ones it
// imports): a MongoDB filter (`formatMongoDb`), a JsonLogic rule (`formatJsonLogic`), a CEL
// expression (`formatCel`). Each takes the query and the fields (only those are written, numbers
// typed by their datatype) and returns its output with what it `skipped`, never a throw.
@Component({
    selector: "example-export-formats",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER, GroupBlock, FormatsPanel],
    template: `
        <div [queryBuilderRoot]="model" [class]="styles.root">
            <group-block />
            <formats-panel />
        </div>
    `,
})
export default class ExportFormats {
    protected readonly styles = styles;
    protected readonly model = createQueryBuilderModel(NESTED, {
        fields: FIELDS,
    });
}
