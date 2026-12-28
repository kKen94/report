import type { KeptNotice } from '@models';

/**
 * Reads what the browser kept of the notices, which another hand may have written.
 *
 * @param saved - the text the browser kept; null when there is none.
 * @returns the notices asked for, and the address the api was given; nothing when they are not there.
 */
export function keptNoticeOf(saved: string | null): KeptNotice | undefined {
  try {
    // An earlier release kept the time alone: the other notice was not there to ask for.
    const { endpoint, time = null, departures = false } = JSON.parse(saved ?? '') as Record<string, unknown>;
    if (typeof endpoint !== 'string' || typeof departures !== 'boolean') return undefined;
    if (time === null) return departures ? { endpoint, time, departures } : undefined;
    if (typeof time !== 'string' || !/^\d{2}:\d{2}$/.test(time)) return undefined;
    return { endpoint, time, departures };
  } catch {
    return undefined;
  }
}
