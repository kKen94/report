import type { Deadline, KeptReport, Parcel, ReportAnswer } from '@models';
import { reportOf } from './report.helper';

/**
 * Reads what the browser kept, which an older release or another hand may have written.
 *
 * @param saved - the text the browser kept; null when there is none.
 * @returns the report, when the pages can read it whole, and the ticks still to send, without the ones that are not.
 */
export function keptReportOf(saved: string | null): KeptReport {
  try {
    const { answer, unsent, arrived } = JSON.parse(saved ?? '') as {
      answer?: ReportAnswer;
      unsent?: Record<string, unknown>;
      arrived?: Record<string, unknown>;
    };
    return { ...(isReadable(answer) && { answer }), unsent: ticksOf(unsent), arrived: ticksOf(arrived) };
  } catch {
    return { unsent: {}, arrived: {} };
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
 * Puts the ticks the api does not know yet on the parcels.
 *
 * @param parcels - the parcels, as the api last gave them.
 * @param arrived - the ticks still to send.
 * @returns the parcels, as the person left them.
 */
export function arrivedOf(parcels: readonly Parcel[], arrived: KeptReport['arrived']): Parcel[] {
  return parcels.map(parcel => ({ ...parcel, arrived: arrived[parcel.id] ?? parcel.arrived }));
}

/**
 * Forgets a tick the api has been told.
 *
 * @param unsent - the ticks still to send, of the deadlines or of the parcels.
 * @param id - which one.
 * @param told - what the api was told of it.
 * @returns the ones left; the same one too, when the person has changed it meanwhile.
 */
export function unsentAfter(unsent: KeptReport['unsent'], id: number, told: boolean): KeptReport['unsent'] {
  return Object.fromEntries(Object.entries(unsent).filter(([each, tick]) => Number(each) !== id || tick !== told));
}

/**
 * @param saved - what the browser kept of some ticks.
 * @returns the ones that are, by the id of what they are on.
 */
function ticksOf(saved: Record<string, unknown> | undefined): KeptReport['unsent'] {
  return Object.fromEntries(
    Object.entries(saved ?? {}).filter(
      (entry): entry is [string, boolean] => /^\d+$/.test(entry[0]) && typeof entry[1] === 'boolean',
    ),
  );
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
