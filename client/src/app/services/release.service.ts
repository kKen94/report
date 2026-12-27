import { DOCUMENT, Injectable, effect, inject, untracked } from '@angular/core';
import { SwUpdate } from '@angular/service-worker';
import { catchError, firstValueFrom, from, of, timeout } from 'rxjs';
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

  constructor() {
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
    // Downloaded while the page is still there: the app then finds it even when the network is too slow to open a page.
    await firstValueFrom(
      from(this.updates.checkForUpdate()).pipe(
        timeout(CONSTANTS.DOWNLOAD_TIMEOUT_MS),
        catchError(() => of(false)),
      ),
    );
    this.isRenewing = false;
    if (this.isBusy()) return;
    this.tried = theirs;
    startAgain(this.document.defaultView!, theirs);
  }

  /**
   * @returns whether starting again would interrupt the person, who has just touched the app or has a sheet open; or
   * whether the app is out of view, where a phone may stop it half way.
   */
  private isBusy(): boolean {
    const { hidden, defaultView } = this.document;
    const isTouched = defaultView!.navigator.userActivation.isActive;
    return hidden || isTouched || this.document.querySelector('dialog[open]') !== null;
  }
}
