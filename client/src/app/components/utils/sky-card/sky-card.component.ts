import { ChangeDetectionStrategy, Component, booleanAttribute, input } from '@angular/core';
import { CONSTANTS } from '@constants';
import type { NavLink, Sky } from '@models';
import { IconComponent } from '../icon/icon.component';
import { SkyComponent } from '../sky/sky.component';

/**
 * The top of a page that opens on the weather: its sky, the name of the page and the words over them (the content). On
 * a phone the header is a part of it. The pages that have it open into each other, so the sky stays where it is.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class:
      'opening relative block overflow-hidden rounded-b-[28px] bg-ground px-4 pb-[18px] text-ink transition-colors duration-500 desk:flex desk:flex-col desk:justify-end desk:rounded-[20px] desk:px-[18px] desk:pb-[15px] night:scheme-dark',
    '[style.view-transition-name]': 'opening',
  },
  imports: [IconComponent, SkyComponent],
  selector: 'report-sky-card',
  templateUrl: './sky-card.component.html',
})
export class SkyCardComponent {
  /** The page. */
  readonly link = input.required<NavLink>();
  /** The sky to show. */
  readonly sky = input.required<Sky>();
  /** The moment it is. */
  readonly now = input.required<number>();
  /** Whether another moment is being looked at. */
  readonly peeking = input(false, { transform: booleanAttribute });

  protected readonly opening = CONSTANTS.PAGES.WEATHER.opening;
}
