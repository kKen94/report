import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import type { TickRow } from '@models';

/**
 * A list of things to tick, each with a round box: a tap strikes one out, and another takes the tick back. What is on
 * its way has its road too, a bar for each step.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  selector: 'report-tick-list',
  styleUrl: './tick-list.component.css',
  templateUrl: './tick-list.component.html',
})
export class TickListComponent {
  /** What it lists. */
  readonly rows = input.required<readonly TickRow[]>();
  /** What it says when there is nothing. */
  readonly empty = input.required<string>();
  /** The person has ticked a row, or taken its tick back. */
  readonly ticked = output<Pick<TickRow, 'id' | 'isTicked'>>();

  /**
   * Tells of a tick.
   *
   * @param id - the row.
   * @param event - its box has changed.
   */
  protected tick(id: number, event: Event): void {
    this.ticked.emit({ id, isTicked: (event.target as HTMLInputElement).checked });
  }
}
