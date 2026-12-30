import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/**
 * An umbrella that opens as much as it is likely to be needed: closed when nothing falls, wide open when it surely does.
 * The text next to it says how likely it is, so it is hidden from screen readers.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  selector: 'report-umbrella',
  templateUrl: './umbrella.component.html',
})
export class UmbrellaComponent {
  /** How likely it is that something falls, in hundredths. */
  readonly share = input.required<number>();

  /** How wide it is, as a part of a whole one: closed, it is still there. */
  protected readonly width = computed(() => 0.2 + (0.8 * this.share()) / 100);
}
