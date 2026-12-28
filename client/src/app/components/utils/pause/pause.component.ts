import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { Pause } from '@models';
import { RowListComponent } from '../row-list/row-list.component';

/** What a page that is not in use yet says instead of the rest: why it is not, what it waits for, what there will be. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  imports: [RowListComponent],
  selector: 'report-pause',
  templateUrl: './pause.component.html',
})
export class PauseComponent {
  /** The pause. */
  readonly pause = input.required<Pause>();
}
