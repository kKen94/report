import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import type { DayRow } from '@models';
import { HourListComponent } from '../hour-list/hour-list.component';
import { IconComponent } from '../icon/icon.component';

/**
 * The weather of a few days, a line each, with its temperatures along those of all of them. A day opens on its hours and
 * on what there is to know of it; the ones open stay so, or the day just pressed would move away from the finger.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: '@container block' },
  imports: [HourListComponent, IconComponent],
  selector: 'report-day-list',
  templateUrl: './day-list.component.html',
})
export class DayListComponent {
  /** The days, in order. */
  readonly days = input.required<readonly DayRow[]>();

  /** The days that are open, as `YYYY-MM-DD`. */
  protected readonly open = signal<ReadonlySet<string>>(new Set());

  /**
   * Opens a day, or closes it.
   *
   * @param day - the day.
   */
  protected turn(day: string): void {
    this.open.update(open =>
      open.has(day) ? new Set([...open].filter(each => each !== day)) : new Set([...open, day]),
    );
  }
}
