import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { FacadeComponent, HeroComponent, IconComponent, LoadProblemComponent, RowListComponent } from '@components';
import { CONSTANTS } from '@constants';
import { housePageOf } from '@helpers';
import { ClockService, ReportService, TintService } from '@services';

/**
 * Casa: the services at home, as a status page of Uptime Kuma sees them. The house has a window for each of its groups,
 * which is dark while something in the group is down.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FacadeComponent, HeroComponent, IconComponent, LoadProblemComponent, RowListComponent],
  selector: 'report-house',
  templateUrl: './house.component.html',
})
export class HouseComponent {
  private readonly reports = inject(ReportService);
  private readonly now = inject(ClockService).now;

  protected readonly link = CONSTANTS.PAGES.HOUSE;
  protected readonly loading = this.reports.loading;
  protected readonly problem = this.reports.problem;
  /** The page; nothing until there is a report. */
  protected readonly page = computed(() => {
    const report = this.reports.report();
    return report && housePageOf(report, this.now());
  });

  constructor() {
    inject(TintService).use({ hue: this.link.hue, chroma: 1, night: false });
  }

  /** Asks for the report again. */
  protected retry(): void {
    this.reports.refresh();
  }
}
