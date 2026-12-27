import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { CONSTANTS } from '@constants';

/**
 * A sheet with a line for each deadline, ticked once it is done. The text next to it says what is left, so it is hidden
 * from screen readers.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  selector: 'report-checklist',
  templateUrl: './checklist.component.html',
})
export class ChecklistComponent {
  /** Whether each deadline is done, in the order of the list. */
  readonly done = input.required<readonly boolean[]>();

  /** The lines drawn: the first ones, each as long as its place on the sheet says. */
  protected readonly rows = computed(() =>
    CONSTANTS.CHECKLIST_LINES.flatMap((line, index) => {
      const isDone = this.done()[index];
      return isDone === undefined ? [] : [{ ...line, isDone }];
    }),
  );
}
