import { DOCUMENT, Injectable, Injector, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { type Observable, firstValueFrom, switchMap, timer } from 'rxjs';
import { DeadlineController, ParcelController, PlaceController, ReportController, StoryController } from '@api';
import { CONSTANTS } from '@constants';
import {
  CLOCK,
  arrivedOf,
  keptReportOf,
  loadProblemOf,
  loaderOf,
  reportOf,
  savedOf,
  tickedOf,
  unsentAfter,
  writtenElsewhere,
} from '@helpers';
import { ApiError, type KeptReport, type LoadProblem, type Place, type Position, type ReportAnswer } from '@models';
import { ClockService } from './clock.service';

/**
 * The report of the day, which every page is drawn from. The browser keeps the last one that arrived and the ticks the
 * api does not know yet: without a network the pages are there, and no tick is lost.
 *
 * Each request waits for the one before: the last answer to arrive has to be the last one asked.
 */
@Injectable({ providedIn: 'root' })
export class ReportService {
  private readonly reports = inject(ReportController);
  private readonly places = inject(PlaceController);
  private readonly deadlines = inject(DeadlineController);
  private readonly parcels = inject(ParcelController);
  private readonly stories = inject(StoryController);
  private readonly clock = inject(CLOCK);
  private readonly minute = inject(ClockService);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly options = { timeout: CONSTANTS.REQUEST_TIMEOUT_MS };
  private readonly kept = signal(this.saved());
  private readonly asked = signal(0);
  private readonly failure = signal<LoadProblem | undefined>(undefined);
  /** The api is asked a moment after the last letter: the next one drops the search that was waiting. */
  private readonly searcher = loaderOf((name: string) =>
    timer(CONSTANTS.SEARCH_WAIT_MS).pipe(switchMap(() => this.places.search({ name }, this.options))),
  );
  /** The end of the last request asked for: it never fails. */
  private last: Promise<unknown> = Promise.resolve();
  /** What the app is to ask by itself and still waits its turn: once is enough, however slow the network is. */
  private readonly waiting = new Set<'report' | 'ticks'>();
  private askedAt = Number.NEGATIVE_INFINITY;

  /** The report, with the deadlines, the parcels and the stories as the person left them; nothing until one arrives. */
  readonly report = computed(() => {
    const { answer, unsent, arrived, saved } = this.kept();
    if (!answer) return undefined;
    const report = reportOf(answer);
    return {
      ...report,
      deadlines: tickedOf(report.deadlines, unsent),
      parcels: arrivedOf(report.parcels, arrived),
      savedStories: savedOf(report.savedStories, saved),
    };
  });
  /** Whether an answer is on its way. */
  readonly loading = computed(() => this.asked() > 0);
  /** Why the report did not come up to date, or the ticks did not go out; nothing once they do. */
  readonly problem = this.failure.asReadonly();
  /** The places found for the last name searched. */
  readonly found = this.searcher.state;

  constructor() {
    writtenElsewhere(this.document, CONSTANTS.REPORT_STORAGE_KEY)
      .pipe(takeUntilDestroyed())
      // Its ticks are to be known here too, or this tab would write over them.
      .subscribe(() => this.kept.update(kept => ({ ...kept, ...this.saved() })));
  }

  /**
   * From now on the report is asked for again every minute, while the app is in view. The api only reads what it has, so
   * it costs little, and its answer also says which release it comes from: a new one is on the screen soon.
   */
  keepFresh(): void {
    effect(
      () => {
        this.minute.now();
        untracked(() => this.refresh(CONSTANTS.RECENT_MS));
      },
      { injector: this.injector },
    );
  }

  /**
   * Brings the report up to date, unless the app is hidden.
   *
   * @param age - how long ago it may have been asked for, in milliseconds, and still be good.
   */
  refresh(age = 0): void {
    if (this.document.hidden || this.clock().getTime() - this.askedAt < age) return;
    this.askedAt = this.clock().getTime();
    void this.askByItself('report', () => this.reports.get(this.options));
  }

  /**
   * Looks for the places with a name; what is found goes in {@link found}.
   *
   * @param name - the name, or its first letters.
   */
  searchPlaces(name: string): void {
    this.searcher.ask(name);
  }

  /**
   * Moves the report to a place: its weather, and the hours there.
   *
   * @param place - the place.
   * @returns why it did not get through, or nothing when it did.
   */
  choosePlace(place: Place): Promise<LoadProblem | undefined> {
    return this.ask(() => this.places.choose(place, this.options));
  }

  /**
   * Moves the report to where the person's device is, if it is not there already.
   *
   * @param position - the point.
   * @returns why it did not get through, or nothing when it did.
   */
  follow(position: Position): Promise<LoadProblem | undefined> {
    return this.ask(() => this.places.follow(position, this.options));
  }

  /**
   * Says whether a deadline is done. It shows at once, and goes out as soon as it can.
   *
   * @param id - the deadline.
   * @param done - whether it is done.
   */
  setDone(id: number, done: boolean): void {
    const kept = this.kept();
    this.keep({ ...kept, unsent: { ...kept.unsent, [id]: done } });
    void this.askByItself('ticks');
  }

  /**
   * Says whether a parcel has arrived. It shows at once, and goes out as soon as it can.
   *
   * @param id - the parcel.
   * @param arrived - whether it has arrived.
   */
  setArrived(id: number, arrived: boolean): void {
    const kept = this.kept();
    this.keep({ ...kept, arrived: { ...kept.arrived, [id]: arrived } });
    void this.askByItself('ticks');
  }

  /**
   * Saves a story of the news, or takes it off. It shows at once, and goes out as soon as it can.
   *
   * @param id - the story.
   * @param isSaved - whether it is saved.
   */
  setSaved(id: string, isSaved: boolean): void {
    const kept = this.kept();
    this.keep({ ...kept, saved: { ...kept.saved, [id]: isSaved } });
    void this.askByItself('ticks');
  }

  /**
   * Waits for the requests made until now, such as a tick on its way.
   *
   * @returns once the last one has ended, whether it got through or not.
   */
  async settled(): Promise<void> {
    await this.last;
  }

  /**
   * Makes a request nobody waits for, unless one like it still waits its turn: that one does. When it does not get
   * through, the page says why, until one does.
   *
   * @param what - what it is for.
   * @param request - makes the request; left out when there are only the ticks to send.
   */
  private async askByItself(what: 'report' | 'ticks', request?: () => Observable<ReportAnswer>): Promise<void> {
    if (this.waiting.has(what)) return;
    this.waiting.add(what);
    void this.last.then(() => this.waiting.delete(what));
    const problem = await this.ask(request);
    if (problem) this.failure.set(problem);
  }

  /**
   * Makes a request once the ones before have ended, after sending the ticks the api does not know yet.
   *
   * @param request - makes the request, which answers with the whole report; left out when there are only the ticks.
   * @returns why it did not get through, or nothing when it did.
   */
  private ask(request?: () => Observable<ReportAnswer>): Promise<LoadProblem | undefined> {
    this.asked.update(count => count + 1);
    const answer = this.last.then(async () => {
      try {
        await this.sendTicks();
        if (request) this.take(await firstValueFrom(request()));
        this.failure.set(undefined);
        return undefined;
      } catch (error) {
        return loadProblemOf(error);
      } finally {
        this.asked.update(count => count - 1);
      }
    });
    this.last = answer;
    return answer;
  }

  /** Sends the ticks the api does not know yet, one at a time. */
  private async sendTicks(): Promise<void> {
    await this.sendEach('unsent', (id, done) => this.deadlines.setDone(Number(id), { done }, this.options));
    await this.sendEach('arrived', (id, arrived) => this.parcels.setArrived(Number(id), { arrived }, this.options));
    await this.sendEach('saved', (id, saved) => this.stories.setSaved(id, { saved }, this.options));
  }

  /**
   * Sends the ticks of a kind, one at a time.
   *
   * @param kind - which ones: of the deadlines, of the parcels, or of the stories.
   * @param send - tells the api one of them, which answers with all that are in its list now.
   */
  private async sendEach(
    kind: 'unsent' | 'arrived' | 'saved',
    send: (id: string, tick: boolean) => Observable<Partial<ReportAnswer>>,
  ): Promise<void> {
    for (const [id, tick] of Object.entries(this.kept()[kind])) {
      const list = await firstValueFrom(send(id, tick)).catch((error: unknown) => {
        // Refused once by the api it would be every time, and no other request would ever leave: what it is on is not
        // there any more. The 404 of a proxy, while the api is away, is no refusal: the tick stays.
        if (!(error instanceof ApiError) || !error.isFromApi || (error.code !== 400 && error.code !== 404)) throw error;
        return undefined;
      });
      const { answer, ...kept } = this.kept();
      this.keep({
        ...kept,
        ...(answer && { answer: { ...answer, ...list } }),
        [kind]: unsentAfter(kept[kind], id, tick),
      });
    }
  }

  /**
   * Takes a report that has arrived.
   *
   * @param answer - the report.
   * @throws Error when the pages could not read it: the one before stays.
   */
  private take(answer: ReportAnswer): void {
    reportOf(answer);
    this.keep({ ...this.kept(), answer });
  }

  /**
   * Keeps the report, and has the browser keep it.
   *
   * @param kept - the report, with the ticks still to send.
   */
  private keep(kept: KeptReport): void {
    this.kept.set(kept);
    try {
      this.document.defaultView?.localStorage.setItem(CONSTANTS.REPORT_STORAGE_KEY, JSON.stringify(kept));
    } catch {
      // The browser refused its storage: it holds until the app closes.
    }
  }

  /**
   * Reads what the browser kept.
   *
   * @returns the report, with the ticks still to send; nothing when the browser refuses its storage.
   */
  private saved(): KeptReport {
    try {
      return keptReportOf(this.document.defaultView?.localStorage.getItem(CONSTANTS.REPORT_STORAGE_KEY) ?? null);
    } catch {
      return keptReportOf(null);
    }
  }
}
