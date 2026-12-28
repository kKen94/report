import { DOCUMENT, Injectable, Injector, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CONSTANTS } from '@constants';
import { CLOCK, positionFrom, writtenElsewhere } from '@helpers';
import type { LoadProblem, Place, PositionProblem } from '@models';
import { ClockService } from './clock.service';
import { ReportService } from './report.service';

/**
 * Where the report is: at a place the person has chosen, or where this device is. A device that is followed says it when
 * the app opens, and once in a while as long as it is in view: no app on the web can do it while it is closed.
 */
@Injectable({ providedIn: 'root' })
export class PlaceService {
  private readonly reports = inject(ReportService);
  private readonly minute = inject(ClockService);
  private readonly clock = inject(CLOCK);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly window = this.document.defaultView;
  private readonly followed = signal(this.saved());
  private readonly refused = signal(false);
  private isAsking = false;
  private toldAt = Number.NEGATIVE_INFINITY;

  /** Whether this device can say where it is: a browser lets it only over a connection that nobody can read. */
  readonly canFollow = this.window?.isSecureContext === true && 'geolocation' in this.window.navigator;
  /** Whether the report goes where this device is. */
  readonly isFollowed = this.followed.asReadonly();
  /** Whether it did not go there because the person has not said yes. */
  readonly isBlocked = this.refused.asReadonly();

  constructor() {
    writtenElsewhere(this.document, CONSTANTS.FOLLOW_STORAGE_KEY)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.followed.set(this.saved()));
  }

  /** From now on a device that is followed says where it is by itself, while the app is in view. */
  keepUp(): void {
    effect(
      () => {
        this.minute.now();
        untracked(() => void this.tellByItself());
      },
      { injector: this.injector },
    );
  }

  /**
   * Has the report go where this device is, from now on.
   *
   * @returns why it did not; nothing when it did.
   */
  async follow(): Promise<PositionProblem | undefined> {
    const before = this.followed();
    this.keep(true);
    const problem = await this.tell();
    if (problem) this.keep(before && problem !== 'blocked');
    return problem;
  }

  /**
   * Moves the report to a place. From now on it stays there, wherever this device goes.
   *
   * @param place - the place.
   * @returns why it did not get through; nothing when it did.
   */
  async choose(place: Place): Promise<LoadProblem | undefined> {
    const before = this.followed();
    // At once: this device may be about to say where it is, and the report would leave the place again.
    this.keep(false);
    this.refused.set(false);
    const problem = await this.reports.choosePlace(place);
    if (problem) this.keep(before);
    return problem;
  }

  /** Tells the api where this device is, when it has not for a while. Who refuses it is not asked again. */
  private async tellByItself(): Promise<void> {
    if (!this.followed() || this.isAsking || this.document.hidden) return;
    if (this.clock().getTime() - this.toldAt < CONSTANTS.POSITION.AGAIN_MS) return;
    if ((await this.tell()) === 'blocked') this.keep(false);
  }

  /**
   * Tells the api where this device is, unless the person chooses a place in the meantime.
   *
   * @returns why it did not get through; nothing when it did.
   */
  private async tell(): Promise<PositionProblem | undefined> {
    if (!this.canFollow || !this.window) return 'not-found';
    this.isAsking = true;
    const position = await positionFrom(this.window.navigator.geolocation);
    this.isAsking = false;
    this.refused.set(position === 'blocked');
    if (typeof position === 'string') return position;
    if (!this.followed()) return undefined;
    const problem = await this.reports.follow(position);
    if (!problem) this.toldAt = this.clock().getTime();
    return problem;
  }

  /**
   * Keeps whether this device is followed, and has the browser keep it.
   *
   * @param isFollowed - whether it is.
   */
  private keep(isFollowed: boolean): void {
    this.followed.set(isFollowed);
    try {
      const storage = this.window?.localStorage;
      if (isFollowed) storage?.setItem(CONSTANTS.FOLLOW_STORAGE_KEY, 'on');
      else storage?.removeItem(CONSTANTS.FOLLOW_STORAGE_KEY);
    } catch {
      // The browser refused its storage: it holds until the app closes.
    }
  }

  /**
   * @returns whether the browser kept that this device is followed.
   */
  private saved(): boolean {
    try {
      return this.window?.localStorage.getItem(CONSTANTS.FOLLOW_STORAGE_KEY) === 'on';
    } catch {
      return false;
    }
  }
}
