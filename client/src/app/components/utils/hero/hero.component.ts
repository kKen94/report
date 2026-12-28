import { ChangeDetectionStrategy, Component, booleanAttribute, input } from '@angular/core';
import type { NavLink, Sentence } from '@models';
import { BackLinkComponent } from '../back-link/back-link.component';
import { IconComponent } from '../icon/icon.component';

/**
 * The top of a page: its name, a sentence that says how things are, and its drawing (the content) under it. Until there is
 * something to say it says why.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  imports: [BackLinkComponent, IconComponent],
  selector: 'report-hero',
  templateUrl: './hero.component.html',
})
export class HeroComponent {
  /** The page. */
  readonly link = input.required<NavLink>();
  /** The sentence; nothing until there is a report. */
  readonly words = input.required<Sentence | undefined>();
  /** What goes with it, at the bottom. */
  readonly fact = input<{ title: string; text: string }>();
  /** Whether the report did not arrive. */
  readonly failed = input(false, { transform: booleanAttribute });
  /** Whether its drawing takes all of the bottom: on a phone the sentence stays over it, however long it is. */
  readonly scenic = input(false, { transform: booleanAttribute });
  /** Whether the page is one a tile of the day opens, so it leads back there. */
  readonly side = input(false, { transform: booleanAttribute });
}
