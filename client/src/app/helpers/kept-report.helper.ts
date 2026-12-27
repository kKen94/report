import type { Deadline, KeptReport, ReportAnswer } from '@models';
import { reportOf } from './report.helper';

/**
 * Reads what the browser kept, which an older release or another hand may have written.
 *
 * @param saved - the text the browser kept; null when there is none.
 * @returns the report, when the pages can read it whole, and the ticks still to send, without the ones that are not.
 */
export function keptReportOf(saved: string | null): KeptReport {
  try {
    const { answer, unsent } = JSON.parse(saved ?? '') as { answer?: ReportAnswer; unsent?: Record<string, unknown> };
    const ticks = Object.entries(unsent ?? {}).filter(
      (entry): entry is [string, boolean] => /^\d+$/.test(entry[0]) && typeof entry[1] === 'boolean',
    );
    return { ...(isReadable(answer) && { answer }), unsent: Object.fromEntries(ticks) };
  } catch {
    return { unsent: {} };
  }
}

/**
 * Puts the ticks the api does not know yet on the deadlines.
 *
 * @param deadlines - the deadlines, as the api last gave them.
 * @param unsent - the ticks still to send.
 * @returns the deadlines, as the person left them.
 */
export function tickedOf(deadlines: readonly Deadline[], unsent: KeptReport['unsent']): Deadline[] {
  return deadlines.map(deadline => ({ ...deadline, done: unsent[deadline.id] ?? deadline.done }));
}

/**
 * Forgets a tick the api has been told.
 *
 * @param unsent - the ticks still to send.
 * @param id - the deadline.
 * @param done - what the api was told of it.
 * @returns the ones left; the same one too, when the person has changed it meanwhile.
 */
export function unsentAfter(unsent: KeptReport['unsent'], id: number, done: boolean): KeptReport['unsent'] {
  return Object.fromEntries(Object.entries(unsent).filter(([each, tick]) => Number(each) !== id || tick !== done));
}

/**
 * @param answer - what the browser kept of a report.
 * @returns whether the pages can read it.
 */
function isReadable(answer: ReportAnswer | undefined): answer is ReportAnswer {
  try {
    return answer !== undefined && reportOf(answer).writtenAt > 0;
  } catch {
    return false;
  }
}
