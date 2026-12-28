import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { HeroComponent, IconComponent, LoadProblemComponent, PaperComponent } from '@components';
import { CONSTANTS } from '@constants';
import { newsPageOf } from '@helpers';
import { ClockService, ReadingService, ReportService, TintService } from '@services';

/**
 * Notizie: a few stories, chosen once a day, so they can be finished. A title opens on what the story says, and from
 * then on the story has been read.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HeroComponent, IconComponent, LoadProblemComponent, PaperComponent],
  selector: 'report-news',
  templateUrl: './news.component.html',
})
export class NewsComponent {
  private readonly reports = inject(ReportService);
  private readonly reading = inject(ReadingService);
  private readonly now = inject(ClockService).now;

  protected readonly link = CONSTANTS.PAGES.NEWS;
  protected readonly loading = this.reports.loading;
  protected readonly problem = this.reports.problem;
  /** The page; nothing until there is a report. */
  protected readonly page = computed(() => {
    const report = this.reports.report();
    return report && newsPageOf(report, this.reading.read(), this.now());
  });

  constructor() {
    inject(TintService).use(CONSTANTS.NEWS_TINT);
  }

  /**
   * Marks a story as read, once it is open.
   *
   * @param id - the story.
   * @param event - it has opened, or closed.
   */
  protected readStory(id: string, event: Event): void {
    if ((event.target as HTMLDetailsElement).open) this.reading.add(id);
  }

  /** Asks for the report again. */
  protected retry(): void {
    this.reports.refresh();
  }
}
