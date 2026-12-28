import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import {
  DayListComponent,
  HeroComponent,
  HorizonComponent,
  LoadProblemComponent,
  PauseComponent,
  RowListComponent,
  WeatherSourceComponent,
} from '@components';
import { CONSTANTS } from '@constants';
import { tripsPageOf } from '@helpers';
import { ClockService, PlaceService, ReportService, TintService } from '@services';

/**
 * Viaggi: how far the next trip is, the light there and here, where to sleep and until when it can be cancelled, and what
 * comes after. An assistant writes the trips: until there is one the page says so. When it is night there, it is dark.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DayListComponent,
    HeroComponent,
    HorizonComponent,
    LoadProblemComponent,
    PauseComponent,
    RowListComponent,
    WeatherSourceComponent,
  ],
  selector: 'report-trips',
  templateUrl: './trips.component.html',
})
export class TripsComponent {
  private readonly reports = inject(ReportService);
  private readonly places = inject(PlaceService);

  protected readonly link = CONSTANTS.PAGES.TRIPS;
  protected readonly now = inject(ClockService).now;
  protected readonly loading = this.reports.loading;
  protected readonly problem = this.reports.problem;
  /** The page; nothing until there is a report. */
  protected readonly page = computed(() => {
    const report = this.reports.report();
    return report && tripsPageOf(report, this.now(), this.places.isFollowed());
  });

  constructor() {
    const tint = inject(TintService);
    effect(() => {
      const page = this.page();
      tint.use({ hue: this.link.hue, chroma: 1, night: page !== undefined && page.way === undefined });
    });
  }

  /** Asks for the report again. */
  protected retry(): void {
    this.reports.refresh();
  }
}
