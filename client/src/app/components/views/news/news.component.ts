import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { DayStripComponent, HeroComponent, IconComponent, LoadProblemComponent, PaperComponent } from '@components';
import { CONSTANTS } from '@constants';
import { newsPageOf } from '@helpers';
import type { OpenShelf } from '@models';
import { ClockService, ReadingService, ReportService, StoryService, TintService } from '@services';

/**
 * Notizie: a few stories, chosen once a day, so they can be finished. A title opens on what the story says, and from
 * then on the story has been read. The ones of the days before are a tap away, and so are the ones the person saves.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DayStripComponent, HeroComponent, IconComponent, LoadProblemComponent, PaperComponent],
  selector: 'report-news',
  templateUrl: './news.component.html',
})
export class NewsComponent {
  private readonly reports = inject(ReportService);
  private readonly stories = inject(StoryService);
  private readonly reading = inject(ReadingService);
  private readonly now = inject(ClockService).now;
  /** The name of what the person looks at in place of the stories of the day: a day gone by, or the saved ones. */
  private readonly name = signal<string | undefined>(undefined);

  protected readonly link = CONSTANTS.PAGES.NEWS;
  /** The story the page of the day led to, by its id: it is open already. */
  protected readonly asked = inject(ActivatedRoute).snapshot.fragment;
  protected readonly loading = this.reports.loading;
  protected readonly problem = this.reports.problem;
  /** The same, with what the api says of it; nothing for the stories of the day, which are in the report. */
  protected readonly opened = computed((): OpenShelf | undefined => {
    const name = this.name();
    return name === undefined ? undefined : { name, list: this.stories.list() };
  });
  /** The page; nothing until there is a report. */
  protected readonly page = computed(() => {
    const report = this.reports.report();
    return report && newsPageOf(report, this.reading.read(), this.now(), this.opened());
  });

  constructor() {
    inject(TintService).use(CONSTANTS.NEWS_TINT);
  }

  /**
   * Shows the stories of a day.
   *
   * @param day - the day, as `YYYY-MM-DD`.
   */
  protected openDay(day: string): void {
    // The last one is the first of the row, and it is in the report: tomorrow it will be another.
    const isLast = day === this.page()?.shelf?.days[0]?.day;
    this.open(isLast ? undefined : day);
  }

  /** Shows the saved stories, or the ones of the day again. */
  protected openSaved(): void {
    this.open(this.name() === CONSTANTS.NEWS.SAVED ? undefined : CONSTANTS.NEWS.SAVED);
  }

  /** Asks again for the stories that did not arrive. */
  protected openAgain(): void {
    this.open(this.name());
  }

  /**
   * Saves a story, or takes it off.
   *
   * @param id - the story.
   * @param isSaved - whether it is saved.
   */
  protected setSaved(id: string, isSaved: boolean): void {
    this.reports.setSaved(id, isSaved);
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

  /**
   * @param name - what to show; nothing for the stories of the day.
   */
  private open(name: string | undefined): void {
    this.name.set(name);
    if (name !== undefined) this.stories.open(name);
  }
}
