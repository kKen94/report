import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { CONSTANTS } from '@constants';
import { IconComponent } from '../icon/icon.component';

/** The arrow of a page that a tile of the day opens: it leads back to the day. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  imports: [IconComponent],
  selector: 'report-back-link',
  templateUrl: './back-link.component.html',
})
export class BackLinkComponent {
  private readonly router = inject(Router);
  private readonly location = inject(Location);

  /** Where it leads back to. */
  protected readonly home = CONSTANTS.PAGES.TODAY;

  /**
   * Goes back to the day. When the page was opened from there it is a step back, so the day is at the point where it was
   * left, with the tile the page closes into; otherwise the day opens from its top. Another tab, which some keys ask for,
   * is left to the browser.
   *
   * @param event - the press.
   */
  protected goBack(event: MouseEvent): void {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const here = this.router.lastSuccessfulNavigation();
    const isFromHome = here?.previousNavigation?.finalUrl?.toString() === this.home.path;
    // After a step back or forward of the browser's own, what comes before in its history is not known.
    if (isFromHome && here?.trigger === 'imperative') this.location.back();
    else void this.router.navigateByUrl(this.home.path);
  }
}
