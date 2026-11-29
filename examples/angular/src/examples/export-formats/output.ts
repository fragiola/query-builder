import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import * as styles from "./styles";

let outputs = 0;

@Component({
    selector: "format-output",
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <section [attr.aria-labelledby]="caption" [class]="styles.output">
            <span [id]="caption" [class]="styles.caption">{{ label() }}{{ skipped() > 0 ? " (" + skipped() + " left out)" : "" }}</span>
            <!-- a scrolling block takes the keyboard -->
            <pre tabindex="0" [attr.data-testid]="id()" [class]="styles.code">{{ text() }}</pre>
        </section>
    `,
})
export class Output {
    readonly id = input.required<string>();
    readonly label = input.required<string>();
    readonly text = input.required<string>();
    readonly skipped = input.required<number>();
    protected readonly styles = styles;
    protected readonly caption = `format-output-${++outputs}`;
}
