import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { CONSTANTS } from '@constants';

/**
 * A sun with a ray lit for each point of the UV index: all of them are lit where it is extreme. The text next to it says
 * how strong it is, so it is hidden from screen readers.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  selector: 'report-rays',
  templateUrl: './rays.component.html',
})
export class RaysComponent {
  /** The UV index. */
  readonly index = input.required<number>();

  /** Where each ray is, in degrees from the top. */
  protected readonly turns = Array.from(
    { length: CONSTANTS.WEATHER.MOST_RAYS },
    (_ray, index) => (index * 360) / CONSTANTS.WEATHER.MOST_RAYS,
  );
}
