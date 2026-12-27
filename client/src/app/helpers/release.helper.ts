import type { Restart } from '@models';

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
export function restartIn(history: History | undefined): Restart | undefined {
  const { restart, ...rest } = (history?.state ?? {}) as { restart?: Restart };
  if (restart) history?.replaceState(rest, '');
  return restart;
}
