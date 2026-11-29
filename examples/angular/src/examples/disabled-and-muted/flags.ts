import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { Badge } from "#/components/atoms/badge";

// What a node is, in words: locked (itself or by a group above it), muted.
@Component({
    selector: "node-flags",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Badge],
    template: `
        @if (disabled()) {
            <span kitBadge variant="outline">Locked</span>
        }
        @if (muted()) {
            <span kitBadge variant="outline">Muted</span>
        }
    `,
})
export class Flags {
    readonly muted = input.required<boolean>();
    readonly disabled = input.required<boolean>();
}
