import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { DayRow } from '@models';
import { IconComponent } from '../icon/icon.component';

/** The weather of a few days, a line each, with its temperatures along those of all of them. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: '@container block' },
  imports: [IconComponent],
  selector: 'report-day-list',
  templateUrl: './day-list.component.html',
})
export class DayListComponent {
  /** The days, in order. */
  readonly days = input.required<readonly DayRow[]>();
}
