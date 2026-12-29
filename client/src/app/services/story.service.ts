import { Injectable, inject } from '@angular/core';
import { type Observable, from, map, switchMap } from 'rxjs';
import { NewsController, StoryController } from '@api';
import { CONSTANTS } from '@constants';
import { loaderOf, storiesOf } from '@helpers';
import type { NewsAnswer } from '@models';
import { ReportService } from './report.service';

/**
 * The stories that are not in the report: the ones of a day gone by, and the ones the person has saved. They are asked
 * for when somebody opens them, and only while there is a network.
 */
@Injectable({ providedIn: 'root' })
export class StoryService {
  private readonly reports = inject(ReportService);
  private readonly news = inject(NewsController);
  private readonly stories = inject(StoryController);
  private readonly options = { timeout: CONSTANTS.REQUEST_TIMEOUT_MS };
  private readonly loader = loaderOf((name: string) =>
    this.listOf(name).pipe(map(({ stories }) => storiesOf(stories))),
  );

  /** The stories opened last. */
  readonly list = this.loader.state;

  /**
   * Asks for some stories; they go in {@link list}.
   *
   * @param name - the day they are of, as `YYYY-MM-DD`, or the name of the saved ones.
   */
  open(name: string): void {
    this.loader.ask(name);
  }

  /**
   * @param name - the day, or the name of the saved ones.
   * @returns the request for their stories.
   */
  private listOf(name: string): Observable<Pick<NewsAnswer, 'stories'>> {
    if (name !== CONSTANTS.NEWS.SAVED) return this.news.read(name, this.options);
    // One saved a moment ago has to be there: the api hears of it first.
    return from(this.reports.settled()).pipe(switchMap(() => this.stories.saved(this.options)));
  }
}
