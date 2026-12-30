import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  afterNextRender,
  computed,
  input,
  viewChild,
} from '@angular/core';
import type { HourRow } from '@models';
import { IconComponent } from '../icon/icon.component';

/**
 * Some hours of weather, one after the other: the line of the temperatures goes through all of them, over what falls and
 * the wind. They scroll sideways where they do not fit.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  imports: [IconComponent],
  selector: 'report-hour-list',
  templateUrl: './hour-list.component.html',
})
export class HourListComponent {
  /** The hours, in order. */
  readonly hours = input.required<readonly HourRow[]>();
  /** What they are, for whoever does not see them. */
  readonly label = input.required<string>();
  /** The hour they open on, by when it begins: the ones before are a scroll away. The first one, when it is not said. */
  readonly start = input<number>();

  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');

  /** Whether something falls in one of them, or may: otherwise there is no room to leave for it. */
  protected readonly isWet = computed(() =>
    this.hours().some(({ chance, wet }) => chance !== undefined || wet !== undefined),
  );

  constructor() {
    afterNextRender(() => {
      const list = this.list().nativeElement;
      const first = list.children[this.hours().findIndex(({ from }) => from === this.start())];
      if (first instanceof HTMLElement) list.scrollLeft = first.offsetLeft;
    });
  }
}
