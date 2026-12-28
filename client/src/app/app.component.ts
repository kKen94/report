import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { BackLinkComponent, IconComponent, SettingsComponent, TabBarComponent } from '@components';
import { CONSTANTS } from '@constants';
import type { NavLink } from '@models';
import { PlaceService, ReleaseService, ReportService } from '@services';

/**
 * The shell around every page: the header, with the name of the page on a phone and the sections on a wide screen; the
 * page; the bar of the sections at the bottom of a phone; and the settings, in a sheet. It keeps the report, and the app
 * itself, up to date.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:visibilitychange)': 'comeBack()', '(window:online)': 'refresh()' },
  imports: [
    BackLinkComponent,
    IconComponent,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    SettingsComponent,
    TabBarComponent,
  ],
  selector: 'report-root',
  templateUrl: './app.component.html',
})
export class AppComponent {
  private readonly router = inject(Router);
  private readonly releases = inject(ReleaseService);
  private readonly reports = inject(ReportService);

  /** The sections, in the order the header lists them. */
  protected readonly links: readonly NavLink[] = CONSTANTS.NAV_LINKS;
  /** The address of the page that is open; empty until the first one is. */
  private readonly url = computed(() => this.router.lastSuccessfulNavigation()?.finalUrl?.toString() ?? '');
  /** The page that is open, when a tile opens it. */
  protected readonly side = computed(() => CONSTANTS.SIDE_LINKS.find(({ path }) => this.url().startsWith(path)));
  /** The page that is open. */
  protected readonly page = computed(() => this.side() ?? this.links.find(({ path }) => this.url().startsWith(path)));

  constructor() {
    this.reports.keepFresh();
    inject(PlaceService).keepUp();
  }

  /** Brings the app and the report up to date as soon as the person comes back. */
  protected comeBack(): void {
    this.releases.comeBack();
    this.refresh();
  }

  /** Brings the report up to date. */
  protected refresh(): void {
    this.reports.refresh();
  }
}
