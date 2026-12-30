import { ChangeDetectionStrategy, Component, input, linkedSignal } from '@angular/core';

/**
 * A compass, north at the top, with an arrow that goes where the wind does. The text next to it says where it comes from,
 * so it is hidden from screen readers.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  selector: 'report-compass',
  templateUrl: './compass.component.html',
})
export class CompassComponent {
  /** Where the wind comes from, in degrees from the north, clockwise; nothing when nobody knows. */
  readonly from = input.required<number | undefined>();

  /** How far the arrow has turned: past a whole turn, when from there it is the shortest way. */
  protected readonly turn = linkedSignal<number | undefined, number | undefined>({
    source: this.from,
    computation: (from, previous) => {
      if (from === undefined) return undefined;
      const last = previous?.value ?? 180;
      return last + ((((from + 180 - last) % 360) + 540) % 360) - 180;
    },
  });
}
