import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { LucideLock, LucideLockOpen } from "@lucide/angular";
import { Button } from "#/components/atoms/clickable";
import { injectFlag } from "./inject-flag";
import * as styles from "./styles";

@Component({
    selector: "lock-toggle",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Button, LucideLock, LucideLockOpen],
    template: `
        <button kitButton variant="icon" shape="square" size="sm" [attr.aria-label]="label()"
            [attr.aria-pressed]="flag.on()" [disabled]="!flag.allowed()" [class]="styles.toggle"
            (click)="toggle()">
            @if (flag.on()) {
                <svg lucideLock aria-hidden="true"></svg>
            } @else {
                <svg lucideLockOpen aria-hidden="true"></svg>
            }
        </button>
    `,
})
export class LockToggle {
    readonly nodeId = input.required<string>();
    readonly label = input.required<string>();
    protected readonly styles = styles;
    protected readonly flag = injectFlag(() => this.nodeId(), "disabled");

    protected toggle() {
        this.flag.model().run("node.set-disabled", {
            nodeId: this.nodeId(),
            disabled: !this.flag.on(),
        });
    }
}
