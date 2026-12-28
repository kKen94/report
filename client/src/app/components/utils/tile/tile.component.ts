import { ChangeDetectionStrategy, Component, booleanAttribute, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import type { NavLink } from '@models';
import { IconComponent } from '../icon/icon.component';

/** A card of the day that opens a page of its own, with the page's colour, its drawing (the content) and a line. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block', '[class.animate-enter]': 'isNew', '[class.col-span-2]': 'wide()' },
  imports: [IconComponent, RouterLink],
  selector: 'report-tile',
  templateUrl: './tile.component.html',
})
export class TileComponent {
  /** The page it opens. */
  readonly link = input.required<NavLink>();
  /** How things are there. */
  readonly line = input.required<string>();
  /** Whether it takes two columns: on a phone all the width, on a wide screen enough for its drawing beside the line. */
  readonly wide = input(false, { transform: booleanAttribute });
  /** Whether its drawing is beside the line on a phone too. */
  readonly beside = input(false, { transform: booleanAttribute });
  /** Whether it gets taller for a line that would reach its drawing, instead of cutting the end of it. */
  readonly grows = input(false, { transform: booleanAttribute });

  /** Whether it comes in with a movement: after a step back it is there already, for its page to close into. */
  protected readonly isNew = inject(Router).lastSuccessfulNavigation()?.trigger !== 'popstate';
}
