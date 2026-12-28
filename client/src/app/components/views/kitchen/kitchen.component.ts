import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { HeroComponent, IconComponent, LoadProblemComponent, PlateComponent, RowListComponent } from '@components';
import { CONSTANTS } from '@constants';
import { kitchenPageOf } from '@helpers';
import { ClockService, ReportService, TintService } from '@services';

/**
 * Cena: what there is to eat this evening and in the next days, and what is left to buy, as menu, the app of the recipes,
 * says. Here it is only read: each part leads to the page of menu where it is changed.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HeroComponent, IconComponent, LoadProblemComponent, PlateComponent, RowListComponent],
  selector: 'report-kitchen',
  templateUrl: './kitchen.component.html',
})
export class KitchenComponent {
  private readonly reports = inject(ReportService);
  private readonly now = inject(ClockService).now;

  protected readonly link = CONSTANTS.PAGES.KITCHEN;
  protected readonly loading = this.reports.loading;
  protected readonly problem = this.reports.problem;
  /** The page; nothing until there is a report. */
  protected readonly page = computed(() => {
    const report = this.reports.report();
    return report && kitchenPageOf(report, this.now());
  });

  constructor() {
    inject(TintService).use({ hue: this.link.hue, chroma: 1, night: false });
  }

  /** Asks for the report again. */
  protected retry(): void {
    this.reports.refresh();
  }
}
