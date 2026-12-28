import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DialComponent, HeroComponent, IconComponent, LoadProblemComponent } from '@components';
import { CONSTANTS } from '@constants';
import { agendaPageOf } from '@helpers';
import { ClockService, ReportService, TintService } from '@services';

/**
 * Agenda: how much time is free and what comes next, the appointments of the week a day at a time, and the deadlines,
 * which Claude writes and the person ticks.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DialComponent, HeroComponent, IconComponent, LoadProblemComponent],
  selector: 'report-agenda',
  styleUrl: './agenda.component.css',
  templateUrl: './agenda.component.html',
})
export class AgendaComponent {
  private readonly reports = inject(ReportService);
  private readonly now = inject(ClockService).now;

  protected readonly link = CONSTANTS.PAGES.AGENDA;
  protected readonly loading = this.reports.loading;
  protected readonly problem = this.reports.problem;
  /** The day the person has chosen; nothing until they do. */
  protected readonly chosen = signal<string | undefined>(undefined);
  /** The page; nothing until there is a report. */
  protected readonly page = computed(() => {
    const report = this.reports.report();
    return report && agendaPageOf(report, this.now(), this.chosen());
  });

  constructor() {
    inject(TintService).use(CONSTANTS.AGENDA_TINT);
  }

  /**
   * Ticks a deadline, or takes the tick back.
   *
   * @param id - the deadline.
   * @param event - its box has changed.
   */
  protected setDone(id: number, event: Event): void {
    this.reports.setDone(id, (event.target as HTMLInputElement).checked);
  }

  /** Asks for the report again. */
  protected retry(): void {
    this.reports.refresh();
  }
}
