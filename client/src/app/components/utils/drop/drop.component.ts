import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * A drop, as full as the air is damp. The text next to it says how damp it is, so it is hidden from screen readers.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  selector: 'report-drop',
  templateUrl: './drop.component.html',
})
export class DropComponent {
  /** How damp the air is, in hundredths. */
  readonly level = input.required<number>();
}
