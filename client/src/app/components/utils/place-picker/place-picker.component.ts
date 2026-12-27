import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';
import { CONSTANTS } from '@constants';
import type { LoadProblem, Place } from '@models';
import { ReportService } from '@services';
import { IconComponent } from '../icon/icon.component';

/**
 * Where the person is: the places they were in, a tap away, and a search for any other. The weather, and every hour of
 * the app, are the ones there.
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
  private readonly problem = signal<LoadProblem | undefined>(undefined);

  /** The report has moved to the place chosen. */
  readonly moved = output();

  /** What is written in the search. */
  protected readonly typed = signal('');
  /** The place the report is moving to; nothing when it is not. */
  protected readonly moving = signal<Place | undefined>(undefined);
  /** The place the report is of. */
  protected readonly current = computed(() => this.report.report()?.place);
  /** Whether the letters written are enough for a search. */
  protected readonly isSearching = computed(() => this.typed().trim().length >= CONSTANTS.SEARCH_LETTERS);
  /** The places to choose from: the ones found, or the current one and the ones before it. */
  protected readonly places = computed<readonly Place[]>(() => {
    if (this.isSearching()) return this.report.found().value?.places ?? [];
    const { place, recentPlaces = [] } = this.report.report() ?? {};
    return place ? [place, ...recentPlaces] : recentPlaces;
  });
  /** What to say of the search, or of the move. */
  protected readonly message = computed(() => {
    const moving = this.moving();
    if (moving) return `Vado a ${moving.name}…`;
    const problem = this.problem() ?? (this.isSearching() ? this.report.found().problem : undefined);
    if (problem) return CONSTANTS.LOAD_PROBLEMS[problem].title;
    if (!this.isSearching()) return undefined;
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
  protected async choose(place: Place): Promise<void> {
    if (this.moving()) return;
    this.moving.set(place);
    const problem = await this.report.choosePlace(place);
    this.moving.set(undefined);
    this.problem.set(problem);
    if (problem) return;
    this.typed.set('');
    this.moved.emit();
  }
}
