import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { RowSection } from '@models';
import { IconComponent } from '../icon/icon.component';

/**
 * A part of a page: its title, what goes under it (the content), and a line for each thing it lists, with its drawing.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  imports: [IconComponent],
  selector: 'report-row-list',
  templateUrl: './row-list.component.html',
})
export class RowListComponent {
  /** What it lists. */
  readonly section = input.required<RowSection>();
}
