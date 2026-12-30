import { ChangeDetectionStrategy, Component, booleanAttribute, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import type { NavLink, TileWords } from '@models';
import { IconComponent } from '../icon/icon.component';

/** A card of the day that opens a page of its own: the main thing there, with the page's colour and its drawing (the content). */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  // On a wide screen two are next to the sky and the others two in a row: when one is left over, the third has its own.
  host: { class: 'mx-4 block desk:mx-0 desk:nth-4:nth-last-[odd]:col-span-2', '[class.animate-enter]': 'isNew' },
  imports: [IconComponent, RouterLink],
  selector: 'report-tile',
  templateUrl: './tile.component.html',
})
export class TileComponent {
  /** The page it opens. */
  readonly link = input.required<NavLink>();
  /** What there is to know first of it. */
  readonly said = input.required<TileWords>();
  /** Whether its words take all the width, and not what the drawing leaves. */
  readonly full = input(false, { transform: booleanAttribute });

  /** Whether it comes in with a movement: after a step back it is there already, for its page to close into. */
  protected readonly isNew = inject(Router).lastSuccessfulNavigation()?.trigger !== 'popstate';
}
