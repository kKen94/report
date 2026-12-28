import { ChangeDetectionStrategy, Component, booleanAttribute, input } from '@angular/core';

/**
 * A plate, with a sprig on it when there is a dinner for the evening. The text says the same, so it is hidden from screen
 * readers.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  selector: 'report-plate',
  templateUrl: './plate.component.html',
})
export class PlateComponent {
  /** Whether there is something on it. */
  readonly full = input(false, { transform: booleanAttribute });
}
