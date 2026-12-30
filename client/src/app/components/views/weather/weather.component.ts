import { ViewportScroller } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import {
  CompassComponent,
  DayLineComponent,
  DayListComponent,
  DropComponent,
  HourListComponent,
  IconComponent,
  LoadProblemComponent,
  MoonComponent,
  PlacePickerComponent,
  RaysComponent,
  SkyCardComponent,
  SunPathComponent,
  UmbrellaComponent,
  WeatherSourceComponent,
} from '@components';
import { CONSTANTS } from '@constants';
import { weatherMomentOf, weatherPageOf } from '@helpers';
import type { WeatherMoment } from '@models';
import { ClockService, ReportService, TintService } from '@services';

/**
 * Meteo: the sky and how it feels, the line of the day that shows any other hour of it, what the weather measures then,
 * the hours of a day from now and the days after, which open. The page takes the colours of the sky.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CompassComponent,
    DayLineComponent,
    DayListComponent,
    DropComponent,
    HourListComponent,
    IconComponent,
    LoadProblemComponent,
    MoonComponent,
    PlacePickerComponent,
    RaysComponent,
    SkyCardComponent,
    SunPathComponent,
    UmbrellaComponent,
    WeatherSourceComponent,
  ],
  selector: 'report-weather',
  templateUrl: './weather.component.html',
})
export class WeatherComponent {
  private readonly reports = inject(ReportService);
  private readonly viewport = inject(ViewportScroller);

  protected readonly link = CONSTANTS.PAGES.WEATHER;
  protected readonly stay = CONSTANTS.WEATHER.PEEK_MS;
  protected readonly now = inject(ClockService).now;
  protected readonly report = this.reports.report;
  protected readonly loading = this.reports.loading;
  protected readonly problem = this.reports.problem;
  /** The moment the person looks at, by dragging the day line; nothing when it is now. */
  protected readonly peek = signal<number | undefined>(undefined);
  /** The name of the place the weather is of. */
  protected readonly place = computed(() => this.report()?.place?.name);
  /** The page; nothing until there is a report, of a place. */
  protected readonly page = computed(() => {
    const report = this.report();
    return report?.place && weatherPageOf(report, this.now());
  });
  /** The weather of the moment shown. */
  protected readonly moment = computed<WeatherMoment>(() => {
    const report = this.report();
    if (report?.place) return weatherMomentOf(report, this.now(), this.peek());
    return CONSTANTS.FIRST_MOMENT;
  });

  constructor() {
    const tint = inject(TintService);
    effect(() => tint.use(this.moment().sky));
  }

  /** Shows the page from its top: a phone moves it up to make room for its keyboard. */
  protected showTop(): void {
    this.viewport.scrollToPosition([0, 0]);
  }

  /** Asks for the report again. */
  protected retry(): void {
    this.reports.refresh();
  }
}
