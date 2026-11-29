import { ChangeDetectionStrategy, Component } from "@angular/core";
import {
    createQueryBuilderModel,
    QUERY_BUILDER,
} from "@fragiola/query-builder-angular";
import { FIELDS } from "../_kit/fields";
import { GroupBlock } from "./group-block";
import { MAX_LEVELS } from "./levels";
import { DEEP } from "./query";
import * as styles from "./styles";

// The model's `maxLevels` refuses any command that would put a group past the limit (`group.add`,
// `node.group`, a move). The app asks before it offers: `model.can` disables the button, and
// `model.check` gives the refusal, which the app words beside the button (`aria-describedby`).
@Component({
    selector: "example-max-levels",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [QUERY_BUILDER, GroupBlock],
    template: `
        <div [queryBuilderRoot]="model" [class]="styles.root">
            <group-block />
        </div>
    `,
})
export default class MaxLevels {
    protected readonly styles = styles;
    protected readonly model = createQueryBuilderModel(DEEP, {
        fields: FIELDS,
        maxLevels: MAX_LEVELS,
    });
}
