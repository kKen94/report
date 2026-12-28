import { DOCUMENT, Injectable, effect, inject, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SwUpdate } from '@angular/service-worker';
import { catchError, defer, filter, firstValueFrom, fromEvent, map, merge, of, timer } from 'rxjs';
import { CONSTANTS } from '@constants';
import { API_RELEASE, PAGE_RELEASE, RESTART, startAgain } from '@helpers';
import { ClockService } from './clock.service';

/**
 * Keeps the app on the release the api runs. The page carries the one it was built as, and every answer of the api its
 * own: when the two differ, the app starts again by itself. A phone gives back an app it kept in memory without loading
 * anything, and it would stay on the old one for days.
 *
 * It takes nothing away: the report and the ticks still to send are in the browser, the page opens again at the same
 * height, and whoever is doing something is left alone until the next minute.
 */
@Injectable({ providedIn: 'root' })
export class ReleaseService {
  private readonly updates = inject(SwUpdate);
  private readonly document = inject(DOCUMENT);
  private readonly minute = inject(ClockService);
  private readonly ours = inject(PAGE_RELEASE);
  private readonly theirs = inject(API_RELEASE);
  /** The release it has started again for: one that did not come is tried again only once the person is back. */
  private tried = inject(RESTART)?.release;
  private isRenewing = false;
  /** Whether a finger is on the screen: the browser counts a touch as such only once it ends. */
  private isHeld = false;

  constructor() {
    merge(...CONSTANTS.TOUCHES.map(name => fromEvent<TouchEvent>(this.document, name)))
      .pipe(takeUntilDestroyed())
      .subscribe(({ touches }) => (this.isHeld = touches.length > 0));
    effect(() => {
      this.minute.now();
      this.theirs();
      untracked(() => void this.renew());
    });
  }

  /** The app comes into view or leaves it: once it is back, a release that did not come the last time is tried again. */
  comeBack(): void {
    this.tried = undefined;
    void this.renew();
  }

  /** Starts the app again on the release of the api, when it is another one and nobody is in the middle of something. */
  private async renew(): Promise<void> {
    const theirs = this.theirs();
    if (!this.ours || !theirs || theirs === this.ours || theirs === this.tried) return;
    if (this.isRenewing || this.isBusy()) return;
    this.isRenewing = true;
    const isHere = await this.download();
    this.isRenewing = false;
    if (!isHere || this.isBusy()) return;
    this.tried = theirs;
    startAgain(this.document.defaultView!, theirs);
  }

  /**
   * Brings the release of the api to the phone, while the page is still there.
   *
   * @returns whether the next page is of that release: it has come down now, it had already, or there is no service
   *   worker and the server gives every page. Not when it is late or broke half way: the page would open as it is.
   */
  private download(): Promise<boolean> {
    if (!this.updates.isEnabled) return Promise.resolve(true);
    const hasCome = defer(() => this.updates.checkForUpdate()).pipe(
      catchError(() => of(false)),
      filter(Boolean),
    );
    const wasThere = this.updates.versionUpdates.pipe(
      filter(({ type }) => type === 'NO_NEW_VERSION_DETECTED'),
      map(() => true),
    );
    const isLate = timer(CONSTANTS.DOWNLOAD_TIMEOUT_MS).pipe(map(() => false));
    return firstValueFrom(merge(wasThere, isLate, hasCome));
  }

  /**
   * @returns whether starting again would interrupt the person, who is touching the app or has just done it, has a sheet
   * or a story open, or has begun to write; or whether the app is out of view, where a phone may stop it half way.
   */
  private isBusy(): boolean {
    const { hidden, defaultView } = this.document;
    const isTouched = this.isHeld || defaultView!.navigator.userActivation.isActive;
    return hidden || isTouched || this.document.querySelector(CONSTANTS.BUSY_WITH) !== null;
  }
}
