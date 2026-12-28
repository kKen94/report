import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { CONSTANTS } from '@constants';
import type { WindowLight } from '@models';

/**
 * The front of a house, with a window for each group of services: lit when all is well there, dark when something is
 * down. The day a parcel arrives there is a box next to it. The text says the same, so it is hidden from screen readers.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  selector: 'report-facade',
  templateUrl: './facade.component.html',
})
export class FacadeComponent {
  /** The windows, from the top left. */
  readonly windows = input.required<readonly WindowLight[]>();
  /** Whether there is a box next to the house. */
  readonly box = input(false);

  /** Where each window is, in rows as long as they are many; the last row, when it is shorter, is in the middle. */
  protected readonly panes = computed(() => {
    const { LEFT, TOP, WIDTH, HEIGHT, SHARE, WIDEST } = CONSTANTS.FACADE;
    const windows = this.windows();
    const columns = Math.ceil(Math.sqrt(windows.length));
    const rows = Math.ceil(windows.length / columns);
    const width = WIDTH / columns;
    const height = HEIGHT / rows;
    const side = Math.min(WIDEST, SHARE * width, SHARE * height);
    return windows.map((light, index) => {
      const row = Math.floor(index / columns);
      const missing = row === rows - 1 ? columns * rows - windows.length : 0;
      return {
        light,
        side,
        x: LEFT + ((index % columns) + (missing + 1) / 2) * width - side / 2,
        y: TOP + (row + 0.5) * height - side / 2,
        // However many they are, the last one is lit within a second.
        turn: 1 + (8 * index) / windows.length,
      };
    });
  });
}
