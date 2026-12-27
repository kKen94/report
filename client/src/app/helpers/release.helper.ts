import { DOCUMENT, InjectionToken, type WritableSignal, inject, signal } from '@angular/core';
import type { Restart } from '@models';

/** The release the last answer of the api came from; nothing until one says it. */
export const API_RELEASE = new InjectionToken<WritableSignal<string | null>>('API_RELEASE', {
  factory: (): WritableSignal<string | null> => signal<string | null>(null),
});

/** The release this page was built as: the image writes it in index.html, `dev` on a developer's machine. */
export const PAGE_RELEASE = new InjectionToken<string | undefined>('PAGE_RELEASE', {
  factory: (): string | undefined => inject(DOCUMENT).querySelector<HTMLMetaElement>('meta[name=release]')?.content,
});

/** What the app wrote down before it started again on another release; nothing when somebody opened it. */
export const RESTART = new InjectionToken<Restart | undefined>('RESTART', {
  factory: (): Restart | undefined => restartIn(inject(DOCUMENT).defaultView?.history),
});

/**
 * Starts the app again, on the page and at the height it is at. What it has to know afterwards goes in the state of the
 * browser's history, which outlives the restart and needs no storage.
 *
 * @param window - the app's window.
 * @param release - the release it starts again for.
 */
export function startAgain(
  window: Pick<Window, 'history' | 'scrollY'> & { location: Pick<Location, 'reload'> },
  release: string,
): void {
  const restart: Restart = { release, top: window.scrollY };
  window.history.replaceState({ ...(window.history.state as object | null), restart }, '');
  window.location.reload();
}

/**
 * Reads what the app wrote down before it started again, and takes it away: the next reload is somebody else's.
 *
 * @param history - the browser's history.
 * @returns what was written; nothing when nothing was.
 */
function restartIn(history: History | undefined): Restart | undefined {
  const { restart, ...rest } = (history?.state ?? {}) as { restart?: Restart };
  if (restart) history?.replaceState(rest, '');
  return restart;
}
