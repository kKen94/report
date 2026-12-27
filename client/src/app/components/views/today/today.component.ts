import { NgTemplateOutlet, ViewportScroller } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  ChecklistComponent,
  DayLineComponent,
  DialComponent,
  IconComponent,
  LoadProblemComponent,
  PlacePickerComponent,
  SkyComponent,
} from '@components';
import { CONSTANTS } from '@constants';
import { momentOf, todayOf } from '@helpers';
import type { Moment } from '@models';
import { ClockService, ReportService, TintService } from '@services';

/**
 * Oggi: the title of the day over its sky, the line of the day, what comes next, and the weather of the hours and of the
 * days. The page takes the colours of the sky. Until the person says where they are, it asks.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ChecklistComponent,
    DayLineComponent,
    DialComponent,
    IconComponent,
    LoadProblemComponent,
    NgTemplateOutlet,
    PlacePickerComponent,
    RouterLink,
    SkyComponent,
  ],
  selector: 'report-today',
  templateUrl: './today.component.html',
})
export class TodayComponent {
  private readonly reports = inject(ReportService);
  private readonly viewport = inject(ViewportScroller);

  protected readonly icons = CONSTANTS.CONDITIONS;
  /** The hue of the tiles, which lead to the agenda. */
  protected readonly agendaHue = CONSTANTS.AGENDA_TINT.hue;
  protected readonly now = inject(ClockService).now;
  protected readonly report = this.reports.report;
  protected readonly loading = this.reports.loading;
  protected readonly problem = this.reports.problem;
  /** The moment the person looks at, by dragging the day line; nothing when it is now. */
  protected readonly peek = signal<number | undefined>(undefined);
  /** The page; nothing until there is a report, of a place. */
  protected readonly day = computed(() => {
    const report = this.report();
    return report?.place && todayOf(report, this.now());
  });
  /** The sky and the words of the moment shown. */
  protected readonly moment = computed<Moment>(() => {
    const report = this.report();
    if (report?.place) return momentOf(report, this.now(), this.peek());
    return { sky: CONSTANTS.FIRST_SKY, words: CONSTANTS.NO_HEADLINE, reading: '' };
  });

  constructor() {
    const tint = inject(TintService);
    effect(() => tint.use(this.moment().sky));
  }

  /** Shows the day from its top: a phone moves the page up to make room for its keyboard. */
  protected showDay(): void {
    this.viewport.scrollToPosition([0, 0]);
  }

  /** Asks for the report again. */
  protected retry(): void {
    this.reports.refresh();
  }
}
