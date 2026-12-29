import { ChangeDetectionStrategy, Component, booleanAttribute, input, output } from '@angular/core';
import type { StripDay } from '@models';

/** Some days in a row, to choose one from: a week that fills it, or the days gone by, which can be more than it holds. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  selector: 'report-day-strip',
  templateUrl: './day-strip.component.html',
})
export class DayStripComponent {
  /** The days, in the order to read them. */
  readonly days = input.required<readonly StripDay[]>();
  /** The day that is chosen, as `YYYY-MM-DD`; nothing when it is none of them. */
  readonly chosen = input.required<string | undefined>();
  /** What they are, for whoever does not see them. */
  readonly label = input.required<string>();
  /** Whether they go back from the last one: it stays on the right, and the others scroll in from the left. */
  readonly backwards = input(false, { transform: booleanAttribute });
  /** The person chooses a day. */
  readonly choose = output<string>();

  /**
   * Brings a day wholly into the row: a browser leaves one of which it shows a piece where it is.
   *
   * @param event - the keyboard has reached the day, or somebody has pressed it.
   */
  protected reveal(event: Event): void {
    (event.currentTarget as HTMLElement).scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
}
