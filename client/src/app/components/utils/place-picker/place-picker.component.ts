import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';
import { CONSTANTS } from '@constants';
import type { Place, PositionProblem } from '@models';
import { PlaceService, ReportService } from '@services';
import { IconComponent } from '../icon/icon.component';

/**
 * Where the person is: where this device says, the places they were in, a tap away, and a search for any other. The
 * weather, and every hour of the app, are the ones there.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  imports: [IconComponent],
  selector: 'report-place-picker',
  templateUrl: './place-picker.component.html',
})
export class PlacePickerComponent {
  private readonly report = inject(ReportService);
  private readonly where = inject(PlaceService);
  private readonly problem = signal<PositionProblem | undefined>(undefined);

  /** The report has moved to the place chosen. */
  readonly moved = output();

  /** What is written in the search. */
  protected readonly typed = signal('');
  /** What to say while the report is moving; nothing when it is not. */
  protected readonly moving = signal<string | undefined>(undefined);
  /** Whether this device can say where it is, and whether the report goes there. */
  protected readonly canFollow = this.where.canFollow;
  protected readonly isFollowed = this.where.isFollowed;
  /** The place the report is of. */
  protected readonly current = computed(() => this.report.report()?.place);
  /** Whether the letters written are enough for a search. */
  protected readonly isSearching = computed(() => this.typed().trim().length >= CONSTANTS.SEARCH_LETTERS);
  /** The places to choose from: the ones found, or the current one and the ones before it. */
  protected readonly places = computed<readonly Place[]>(() => {
    if (this.isSearching()) return this.report.found().value?.places ?? [];
    const { place, recentPlaces = [] } = this.report.report() ?? {};
    // Where this device is has a button of its own. Where another one is, is a place as the others.
    return place && !(this.isFollowed() && place.id < 0) ? [place, ...recentPlaces] : recentPlaces;
  });
  /** What to say of the search, or of the move. */
  protected readonly message = computed(() => {
    if (this.moving()) return this.moving();
    const problem = this.problem() ?? (this.isSearching() ? this.report.found().problem : undefined);
    if (problem === 'blocked' || problem === 'not-found') return CONSTANTS.POSITION.TEXTS[problem];
    if (problem) return CONSTANTS.LOAD_PROBLEMS[problem].title;
    if (!this.isSearching()) return this.where.isBlocked() ? CONSTANTS.POSITION.TEXTS.blocked : undefined;
    const { answered, value } = this.report.found();
    return answered && value?.places.length === 0 ? `Non trovo «${this.typed().trim()}».` : undefined;
  });

  /**
   * Looks for a place.
   *
   * @param event - a letter more, or less.
   */
  protected type(event: Event): void {
    this.typed.set((event.target as HTMLInputElement).value);
    this.problem.set(undefined);
    if (this.isSearching()) this.report.searchPlaces(this.typed().trim());
  }

  /**
   * Moves the report to a place.
   *
   * @param place - the place.
   */
  protected choose(place: Place): Promise<void> {
    return this.move(`Vado a ${place.name}…`, () => this.where.choose(place));
  }

  /** Moves the report to where this device is, now and from now on. */
  protected follow(): Promise<void> {
    return this.move('Cerco dove sei…', () => this.where.follow());
  }

  /**
   * Moves the report, unless it is moving already.
   *
   * @param words - what to say in the meantime.
   * @param go - moves it, and says why when it does not get there.
   */
  private async move(words: string, go: () => Promise<PositionProblem | undefined>): Promise<void> {
    if (this.moving()) return;
    this.moving.set(words);
    const problem = await go();
    this.moving.set(undefined);
    this.problem.set(problem);
    if (problem) return;
    this.typed.set('');
    this.moved.emit();
  }
}
