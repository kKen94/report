import { CONSTANTS } from '@constants';
import type { FreeUntil, InfoRow, Report, RowSection, Stay, Trip } from '@models';
import { dateIn, dayLabelOf, daysBetween, inDays, spanOf } from './days.helper';
import { freeUntil, howFar } from './trip-words.helper';
import { atHour, sinceWhen, wallClockOf } from './wall-clock.helper';
import { capitalOf, inLetters, shortOf } from './words.helper';

/**
 * Lists what there is to know of a trip: where to sleep, what is in the calendar on its days, the trips after it, each
 * with where to sleep too, and that a phone keeps it all.
 *
 * @param report - the report.
 * @param trips - the trips that are not over: the next one, and the ones after it.
 * @param now - the moment it is.
 * @param today - the day it is in the place of the report, as `YYYY-MM-DD`.
 * @param timeZone - the time zone of that place.
 * @returns the parts of the page that have something to say.
 */
export function tripSectionsOf(
  report: Report,
  [trip, ...later]: readonly [Trip, ...Trip[]],
  now: number,
  today: string,
  timeZone: string,
): RowSection[] {
  const saved = `Salvato sul telefono ${sinceWhen(report.writtenAt, now, timeZone)}`;
  const sections: RowSection[] = [
    { id: 'stays', title: 'Dove dormi', rows: stayRowsOf(trip, now, timeZone) },
    { id: 'plans', title: 'In agenda', rows: planRowsOf(report, trip, now, today, timeZone) },
    ...later.map(each => ({
      id: `trip-${each.id}`,
      title: each.name,
      rows: [aboutRowOf(each, today), ...stayRowsOf(each, now, timeZone)],
    })),
    {
      id: 'offline',
      title: 'Senza rete',
      rows: [{ id: 'offline', icon: 'offline', title: 'Il viaggio si legge anche in volo', detail: saved }],
    },
  ];
  return sections.filter(({ rows }) => rows.length > 0);
}

/**
 * @param trip - a trip.
 * @param now - the moment it is.
 * @param timeZone - the time zone of the place of the report.
 * @returns the lines of its places to sleep.
 */
function stayRowsOf({ place, stays }: Trip, now: number, timeZone: string): InfoRow[] {
  return stays.flatMap(stay => rowsOfStay(stay, freeUntil(stay.cancelBy, place, now, timeZone)));
}

/**
 * @param stay - a place to sleep.
 * @param until - until when it can be cancelled without paying; nothing when it cannot, or not any more.
 * @returns its line, and one more while it can be cancelled.
 */
function rowsOfStay({ name, where, from, to, cancelBy, note }: Stay, until: FreeUntil | undefined): InfoRow[] {
  const nights = daysBetween(from, to);
  const count = `${capitalOf(inLetters(nights))} ${nights === 1 ? 'notte' : 'notti'}`;
  const id = `${from} ${name}`;
  const about = [where, note].filter(part => part !== undefined);
  const row: InfoRow = { id, icon: 'bed', title: name, detail: [`${count}, ${spanOf(from, to)}`, ...about].join('. ') };
  if (cancelBy === undefined || until === undefined) return [row];
  return [
    row,
    {
      id: `${id} cancel`,
      icon: 'calendar',
      title: `Puoi disdire gratis fino ${until.words}`,
      detail:
        until.days > CONSTANTS.CANCEL_NOTICE_DAYS
          ? `${capitalOf(inDays(until.days))}, te lo ricordo due giorni prima`
          : capitalOf(dateIn(cancelBy, 'il')),
    },
  ];
}

/**
 * @param report - the report.
 * @param trip - the trip.
 * @param now - the moment it is.
 * @param today - the day it is.
 * @param timeZone - the time zone of the place of the report.
 * @returns the appointments on the days of the trip that are left, without the ones that are over; one of many days once.
 */
function planRowsOf({ days }: Report, trip: Trip, now: number, today: string, timeZone: string): InfoRow[] {
  const listed = days
    .filter(({ day }) => day >= today && day >= trip.firstDay && day <= trip.lastDay)
    .flatMap(({ day, appointments }) => appointments.map(appointment => ({ day, ...appointment })));
  return listed
    .filter(({ id, time }, index) => listed.findIndex(each => each.id === id) === index && !(time && time.end <= now))
    .map(({ id, day, title, where, time }) => {
      // One that began before midnight is listed under the day after too.
      const when = time
        ? `${dayLabelOf(wallClockOf(time.start, timeZone).day)} ${atHour(time.start, timeZone)}`
        : dayLabelOf(day);
      const place = where === undefined ? [] : [shortOf(where, CONSTANTS.AGENDA.WHERE_LETTERS)];
      return { id, icon: 'calendar', title, detail: [capitalOf(when), ...place].join(', ') };
    });
}

/**
 * @param trip - a trip after the next one.
 * @param today - the day it is.
 * @returns the line that says when it is, and what helps to have at hand.
 */
function aboutRowOf(trip: Trip, today: string): InfoRow {
  const about = [spanOf(trip.firstDay, trip.lastDay), trip.note].filter(part => part !== undefined);
  return { id: 'about', icon: 'plane', title: capitalOf(howFar(trip, today)), detail: capitalOf(about.join('. ')) };
}
