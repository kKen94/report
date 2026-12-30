import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input } from '@angular/core';
import { CONSTANTS, DRAWINGS } from '@constants';
import { moonAgeAt, moonShadeOf, rainDrops } from '@helpers';
import type { Condition, Sky } from '@models';

/**
 * The sky of a moment, behind the words of the day: the sun or the moon where they are on their way, the moon with the
 * phase it has, and what falls. It moves slowly, and stands still for who asks for less motion. The words over it say
 * the same, so it is hidden from screen readers.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'aria-hidden': 'true',
    '[attr.data-condition]': 'condition()',
    '[attr.data-cover]': 'look().cover',
    '[attr.data-falls]': 'look().falls',
    '[attr.data-light]': 'sky().light',
    '[attr.data-peeking]': "peeking() ? '' : null",
    '[style.--sx]': '14 + 72 * sky().way',
    '[style.--lift]': 'lift()',
    '[style.--bx]': 'isLate() ? 24 : 78',
    '[style.--gx]': 'isLate() ? 8 : 92',
    '[style.--side]': 'sky().way > 0.8 ? -1 : 1',
  },
  selector: 'report-sky',
  styleUrl: './sky.component.css',
  templateUrl: './sky.component.html',
})
export class SkyComponent {
  /** The sky to draw. */
  readonly sky = input.required<Sky>();
  /** What it does. */
  readonly condition = input.required<Condition>();
  /** The moment it is, for the moon. */
  readonly now = input.required<number>();
  /** Whether the hour is being dragged: then the sun keeps up with the finger. */
  readonly peeking = input(false, { transform: booleanAttribute });

  /** What is scattered across the scene. */
  protected readonly scene = DRAWINGS.SCENE;
  protected readonly drops = rainDrops();
  protected readonly look = computed(() => CONSTANTS.CONDITIONS[this.condition()]);
  /** How high the sun is, from 0 to 1. */
  protected readonly lift = computed(() => Math.sin(Math.PI * this.sky().way));
  /** Whether the sun is past the middle of its way: what goes with it is then on the other side. */
  protected readonly isLate = computed(() => this.sky().way > 0.5);
  /** The part of the moon in the shade. */
  protected readonly moon = computed(() => moonShadeOf(moonAgeAt(this.now())));
}
