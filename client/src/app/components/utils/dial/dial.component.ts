import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/**
 * A clock with the hour it is. The slice, from now on, is the time before the next thing to do: the text next to it says
 * the same, so it is hidden from screen readers.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  selector: 'report-dial',
  templateUrl: './dial.component.html',
})
export class DialComponent {
  /** The minutes since midnight. */
  readonly minutes = input.required<number>();
  /** How much of the dial the slice takes, in hundredths. */
  readonly slice = input.required<number>();

  /** The two hands, in degrees from the top. */
  protected readonly hourTurn = computed(() => (this.minutes() % 720) / 2);
  protected readonly minuteTurn = computed(() => (this.minutes() % 60) * 6);
}
