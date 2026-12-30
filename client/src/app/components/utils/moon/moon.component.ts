import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { moonAgeAt, moonShadeOf } from '@helpers';

/** The moon with its phase. The text next to it has the name of the phase, so it is hidden from screen readers. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  selector: 'report-moon',
  templateUrl: './moon.component.html',
})
export class MoonComponent {
  /** The moment it is. */
  readonly now = input.required<number>();

  /** The part of it in the shade. */
  protected readonly shade = computed(() => moonShadeOf(moonAgeAt(this.now())));
}
