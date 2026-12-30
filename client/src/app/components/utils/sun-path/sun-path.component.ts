import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/**
 * The way of the sun over the horizon, with the sun where it is; empty by night. The text next to it says how long the
 * light lasts, so it is hidden from screen readers.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  selector: 'report-sun-path',
  templateUrl: './sun-path.component.html',
})
export class SunPathComponent {
  /** How far the sun is on its way: 0 as it rises, 1 as it sets; nothing by night. */
  readonly way = input.required<number | undefined>();

  /** The middle of the sun, and how much of its way it has gone, as a line with dashes is drawn. */
  protected readonly sun = computed(() => {
    const way = this.way();
    if (way === undefined) return undefined;
    const angle = Math.PI * way;
    return { x: 32 - 26 * Math.cos(angle), y: 46 - 26 * Math.sin(angle), share: `${way * 100} 100` };
  });
}
