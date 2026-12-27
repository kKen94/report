import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { IconComponent, SettingsComponent, TabBarComponent } from '@components';
import { CONSTANTS } from '@constants';
import { ReleaseService, ReportService } from '@services';

/**
 * The shell around every page: the header, with the name of the page on a phone and the sections on a wide screen; the
 * page; the bar of the sections at the bottom of a phone; and the settings, in a sheet. It keeps the report, and the app
 * itself, up to date.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:visibilitychange)': 'comeBack()', '(window:online)': 'refresh()' },
  imports: [IconComponent, RouterLink, RouterLinkActive, RouterOutlet, SettingsComponent, TabBarComponent],
  selector: 'report-root',
  templateUrl: './app.component.html',
})
export class AppComponent {
  private readonly router = inject(Router);
  private readonly releases = inject(ReleaseService);
  private readonly reports = inject(ReportService);

  /** The sections, in the order the header lists them. */
  protected readonly links = CONSTANTS.NAV_LINKS;
  /** The section that is open; none until the first page is. */
  protected readonly section = computed(() => {
    const url = this.router.lastSuccessfulNavigation()?.finalUrl?.toString() ?? '';
    return this.links.find(({ path }) => url.startsWith(path));
  });

  constructor() {
    this.reports.keepFresh();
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
