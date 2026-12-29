import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input } from '@angular/core';
import { CONSTANTS } from '@constants';

/**
 * The page of a newspaper, with a line for each story, which gets dark once it is read: the more they are the thinner
 * the lines, and below the picture they go in two columns, or in three. The text next to it says how many are left, so it
 * is hidden from screen readers.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  selector: 'report-paper',
  templateUrl: './paper.component.html',
})
export class PaperComponent {
  /** Whether each story has been read, in order; none for a page still to be written. */
  readonly read = input.required<readonly boolean[]>();
  /** Whether it is seen from close, without the empty space a tile leaves over it. */
  readonly close = input(false, { transform: booleanAttribute });

  /** The page, with each line in its place. */
  protected readonly page = computed(() => {
    const read = this.read();
    const [few, many, most] = CONSTANTS.PAPERS;
    const { lines, ...paper } = [few, many].find(each => read.length <= each.lines.length) ?? most;
    return {
      ...paper,
      lines: lines.flatMap((line, index) =>
        read.length > 0 && read[index] === undefined ? [] : [{ ...line, isRead: read[index] === true }],
      ),
    };
  });
}
