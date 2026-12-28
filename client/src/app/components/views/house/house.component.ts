import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import {
  FacadeComponent,
  HeroComponent,
  IconComponent,
  LoadProblemComponent,
  PauseComponent,
  RowListComponent,
  TickListComponent,
} from '@components';
import { CONSTANTS } from '@constants';
import { housePageOf } from '@helpers';
import type { TickRow } from '@models';
import { ClockService, ReportService, TintService } from '@services';

/**
 * Casa: the services at home, as a status page of Uptime Kuma sees them, and the parcels, which an assistant reads in
 * the mails of who brings them. The house has a window for each group of services, dark while something in the group is
 * down, and a box at the door on the day a parcel arrives. Without a status page it is of the parcels alone, and with
 * nobody to write them it says what it waits for.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FacadeComponent,
    HeroComponent,
    IconComponent,
    LoadProblemComponent,
    PauseComponent,
    RowListComponent,
    TickListComponent,
  ],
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

  /**
   * Says that a parcel has arrived, or that it has not.
   *
   * @param tick - the parcel, and whether it has.
   */
  protected setArrived({ id, isTicked }: Pick<TickRow, 'id' | 'isTicked'>): void {
    this.reports.setArrived(id, isTicked);
  }

  /** Asks for the report again. */
  protected retry(): void {
    this.reports.refresh();
  }
}
