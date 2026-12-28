import { CONSTANTS } from '@constants';
import type { InfoRow, Report, RowSection, Stay, Trip } from '@models';
import { dateIn, dayLabelOf, daysBetween, inDays, spanOf } from './days.helper';
import { untilDay } from './trip-words.helper';
import { atHour, sinceWhen } from './wall-clock.helper';
import { capitalOf, inLetters, shortOf } from './words.helper';

/**
 * Lists what there is to know of a trip: where to sleep, what is in the calendar on its days, the trips after it, and
 * that a phone keeps it all.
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
    { id: 'stays', title: 'Dove dormi', rows: trip.stays.flatMap(stay => stayRowsOf(stay, today)) },
    { id: 'plans', title: 'In agenda', rows: planRowsOf(report, trip, today, timeZone) },
    { id: 'later', title: 'Dopo', rows: later.map(each => laterRowOf(each, today)) },
    {
      id: 'offline',
      title: 'Senza rete',
      rows: [{ id: 'offline', icon: 'offline', title: 'Il viaggio si legge anche in volo', detail: saved }],
    },
  ];
  return sections.filter(({ rows }) => rows.length > 0);
}

/**
 * @param stay - a place to sleep.
 * @param today - the day it is.
 * @returns its line, and one more while it can be cancelled without paying.
 */
function stayRowsOf({ name, where, from, to, cancelBy, note }: Stay, today: string): InfoRow[] {
  const nights = daysBetween(from, to);
  const count = `${capitalOf(inLetters(nights))} ${nights === 1 ? 'notte' : 'notti'}`;
  const id = `${from} ${name}`;
  const about = [where, note].filter(part => part !== undefined);
  const row: InfoRow = { id, icon: 'bed', title: name, detail: [`${count}, ${spanOf(from, to)}`, ...about].join('. ') };
  if (cancelBy === undefined || cancelBy < today) return [row];
  const days = daysBetween(today, cancelBy);
  return [
    row,
    {
      id: `${id} cancel`,
      icon: 'calendar',
      title: `Puoi disdire gratis fino ${untilDay(cancelBy, today)}`,
      detail:
        days > CONSTANTS.CANCEL_NOTICE_DAYS
          ? `${capitalOf(inDays(days))}, te lo ricordo due giorni prima`
          : capitalOf(dateIn(cancelBy, 'il')),
    },
  ];
}

/**
 * @param report - the report.
 * @param trip - the trip.
 * @param today - the day it is.
 * @param timeZone - the time zone of the place of the report.
 * @returns the appointments on the days of the trip that are left; one of many days once.
 */
function planRowsOf({ days }: Report, trip: Trip, today: string, timeZone: string): InfoRow[] {
  const listed = days
    .filter(({ day }) => day >= today && day >= trip.firstDay && day <= trip.lastDay)
    .flatMap(({ day, appointments }) => appointments.map(appointment => ({ day, ...appointment })));
  return listed
    .filter(({ id }, index) => listed.findIndex(each => each.id === id) === index)
    .map(({ id, day, title, where, time }) => {
      const when = time ? `${dayLabelOf(day)} ${atHour(time.start, timeZone)}` : dayLabelOf(day);
      const place = where === undefined ? [] : [shortOf(where, CONSTANTS.AGENDA.WHERE_LETTERS)];
      return { id, icon: 'calendar', title, detail: [capitalOf(when), ...place].join(', ') };
    });
}

/**
 * @param trip - a trip after the next one.
 * @param today - the day it is.
 * @returns its line.
 */
function laterRowOf({ id, name, firstDay, lastDay }: Trip, today: string): InfoRow {
  const when = capitalOf(inDays(daysBetween(today, firstDay)));
  return { id: String(id), icon: 'plane', title: name, detail: `${when}, ${spanOf(firstDay, lastDay)}` };
}
