import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { CONSTANTS } from '@constants';
import { moonAgeAt, moonShadeOf } from '@helpers';

/**
 * Two mountains over the sea, with the sun of a place where it is at this moment, or its moon by night. The text next to
 * it says how things are there, so it is hidden from screen readers. The sea goes on past its box, as far as the card it
 * is in.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  selector: 'report-horizon',
  templateUrl: './horizon.component.html',
})
export class HorizonComponent {
  /** How far the sun is on its way: 0 as it rises, 1 as it sets; nothing by night. */
  readonly way = input.required<number | undefined>();
  /** The moment it is, which gives the moon its phase. */
  readonly now = input.required<number>();

  protected readonly stars = CONSTANTS.HORIZON_STARS;
  /** The middle of the sun: on the line of the sea at the two ends of the day, and highest at noon. */
  protected readonly sun = computed(() => {
    const way = this.way();
    return way === undefined ? undefined : { x: 84 + 162 * way, y: 118 - 28 * Math.sin(Math.PI * way) };
  });
  /** The part of the moon in the shade. */
  protected readonly moon = computed(() => moonShadeOf(moonAgeAt(this.now())));
}
