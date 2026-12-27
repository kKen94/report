import type { KeptNotice } from '@models';

/**
 * Reads what the browser kept of the morning notice, which another hand may have written.
 *
 * @param saved - the text the browser kept; null when there is none.
 * @returns the time and the address the api was given; nothing when they are not there.
 */
export function keptNoticeOf(saved: string | null): KeptNotice | undefined {
  try {
    const { endpoint, time } = JSON.parse(saved ?? '') as Record<string, unknown>;
    if (typeof endpoint !== 'string' || typeof time !== 'string' || !/^\d{2}:\d{2}$/.test(time)) return undefined;
    return { endpoint, time };
  } catch {
    return undefined;
  }
}
