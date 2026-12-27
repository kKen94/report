import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { CONSTANTS } from '@constants';
import type { IconName } from '@models';

/**
 * A line drawing, in the color of the text around it. It is decorative, hidden from screen readers: the text next to it,
 * or its button's label, says what it means.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex shrink-0' },
  selector: 'report-icon',
  templateUrl: './icon.component.html',
})
export class IconComponent {
  /** Which drawing. */
  readonly name = input.required<IconName>();
  /** Its width and height, in pixels. */
  readonly size = input(24);

  /** The lines of the drawing. */
  protected readonly drawing = computed(() => CONSTANTS.ICONS[this.name()]);
}
