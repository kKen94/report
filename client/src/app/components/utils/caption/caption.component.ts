import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { HighLow } from '@models';

/** The line over the words of a sky card: what they are about, and the highest and the lowest temperature of the day. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-wrap justify-between gap-x-4 text-[15px] desk:text-sm' },
  selector: 'report-caption',
  templateUrl: './caption.component.html',
})
export class CaptionComponent {
  /** What they are about: the place, or the day and the place. */
  readonly title = input.required<readonly string[]>();
  /** The temperatures; nothing when nobody knows them. */
  readonly highLow = input.required<HighLow | undefined>();
}
