import { DOCUMENT, Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { fromEvent, interval, merge } from 'rxjs';
import { CONSTANTS } from '@constants';
import { CLOCK } from '@helpers';

/**
 * The minute it is, for the pages: what they show moves on by itself while they stay open. A phone stops the timers of
 * an app it hides, so it looks again as soon as the app is back.
 */
@Injectable({ providedIn: 'root' })
export class ClockService {
  private readonly clock = inject(CLOCK);
  private readonly minute = signal(this.read());

  /** When the minute it is began, in milliseconds since 1970. */
  readonly now = this.minute.asReadonly();

  constructor() {
    merge(interval(CONSTANTS.CLOCK_MS), fromEvent(inject(DOCUMENT), 'visibilitychange'))
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.minute.set(this.read()));
  }

  /**
   * @returns when the minute it is began: the same for the whole minute, so the pages are drawn again once in it.
   */
  private read(): number {
    const { MINUTE_MS } = CONSTANTS;
    return Math.floor(this.clock().getTime() / MINUTE_MS) * MINUTE_MS;
  }
}
