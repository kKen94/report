import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Three circles, one in the other, that take a breath: a drawing, which says no number. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  selector: 'report-rings',
  templateUrl: './rings.component.html',
})
export class RingsComponent {}
