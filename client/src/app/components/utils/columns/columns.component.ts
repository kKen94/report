import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CONSTANTS } from '@constants';

/** Five columns that grow, one a month, with a coin on the last but one: a drawing, which says no number. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  selector: 'report-columns',
  templateUrl: './columns.component.html',
})
export class ColumnsComponent {
  protected readonly columns = CONSTANTS.COLUMNS.HEIGHTS.map((height, index) => ({
    x: CONSTANTS.COLUMNS.LEFT + CONSTANTS.COLUMNS.STEP * index,
    height,
  }));
}
