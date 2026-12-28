import { CONSTANTS } from '@constants';
import type { Report } from '@models';
import { sinceWhen } from './wall-clock.helper';

/**
 * Says how old a report is, once nobody would take it for the one of now: its appointments are the ones known then.
 *
 * @param report - the report.
 * @param now - the moment it is.
 * @param timeZone - the time zone of the place.
 * @returns the line: `Impegni letti lunedì alle 10: quelli arrivati dopo non ci sono.` Nothing while it is recent.
 */
export function oldReportOf({ writtenAt }: Report, now: number, timeZone: string): string | undefined {
  if (now - writtenAt <= CONSTANTS.STOPPED_MS) return undefined;
  return `Impegni letti ${sinceWhen(writtenAt, now, timeZone)}: quelli arrivati dopo non ci sono.`;
}

/**
 * Says which calendars have not answered for a while: their appointments are the ones they had then.
 *
 * @param report - the report.
 * @param now - the moment it is.
 * @param timeZone - the time zone of the place.
 * @returns a line for each: `Il calendario «Lavoro» non risponde: ultima lettura ieri alle 14:05.`
 */
export function stoppedCalendarsOf({ calendars, writtenAt }: Report, now: number, timeZone: string): string[] {
  // Against the report, not against now: one that was read hours ago has nothing to say of the calendars since.
  const stopped = calendars.filter(({ readAt }) => readAt === undefined || writtenAt - readAt > CONSTANTS.STOPPED_MS);
  return stopped.map(({ name, readAt }) => {
    const which = name === undefined ? 'calendario' : `calendario «${name}»`;
    if (readAt === undefined) return `Il ${which} non risponde.`;
    return `Il ${which} non risponde: ultima lettura ${sinceWhen(readAt, now, timeZone)}.`;
  });
}

/**
 * @param source - something the api asks every minute, with when it last answered.
 * @param now - the moment it is.
 * @returns whether what it said still holds.
 */
export function isFresh({ readAt }: { readAt: number | undefined }, now: number): boolean {
  return readAt !== undefined && now - readAt <= CONSTANTS.FRESH_MS;
}

/**
 * Says when something the api asks every minute last answered.
 *
 * @param source - the thing, with that moment.
 * @param now - the moment it is.
 * @param timeZone - the time zone of the place.
 * @returns the line: `Aggiornato alle 9:58`, `Com’era ieri alle 14:05`. Nothing until it has answered.
 */
export function updatedOf(
  { readAt }: { readAt: number | undefined },
  now: number,
  timeZone: string,
): string | undefined {
  if (readAt === undefined) return undefined;
  return `${isFresh({ readAt }, now) ? 'Aggiornato' : 'Com’era'} ${sinceWhen(readAt, now, timeZone)}`;
}
