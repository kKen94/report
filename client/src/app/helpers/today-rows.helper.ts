import { CONSTANTS } from '@constants';
import type { Appointment, Report, SoonRow } from '@models';
import { appointmentsOf, moveOf } from './agenda.helper';
import { wetSpells } from './day-line.helper';
import { addDays } from './days.helper';
import { atHour, hourOf, untilEnd, wallClockOf } from './wall-clock.helper';
import { capitalOf, lengthOf } from './words.helper';

/**
 * Lists what comes next, under the line of the day: a few appointments, the first thing that falls and the wind.
 *
 * @param report - the report.
 * @param now - the moment it is.
 * @param timeZone - the time zone of the place.
 * @param isTomorrow - whether the line is tomorrow's: then so is the list.
 * @returns the rows, as they start.
 */
export function soonRowsOf(report: Report, now: number, timeZone: string, isTomorrow: boolean): SoonRow[] {
  const { PAGES } = CONSTANTS;
  const { day: today } = wallClockOf(now, timeZone);
  const day = isTomorrow ? addDays(today, 1) : today;
  // Only what begins in the day of the list has an hour there: tonight's dinner, under tomorrow, would be tomorrow's.
  const beginsThen = (start: number): boolean => start > now && wallClockOf(start, timeZone).day === day;
  const left = appointmentsOf(report, day).filter(({ time }) => !time || time.end > now);
  // The next one to move for is always there: it takes the last place when others, such as two whole days, are before it.
  const next = left
    .flatMap(appointment => {
      const { time } = appointment;
      return time && beginsThen(time.start) ? [{ appointment, time }] : [];
    })
    .sort((one, two) => moveOf(one) - moveOf(two))
    .at(0)?.appointment;
  const first = left.slice(0, CONSTANTS.AGENDA.SOON);
  const listed = next && !first.includes(next) ? [...first.slice(0, -1), next] : first;
  const appointments = listed.map(({ id, title, time }) => ({
    from: time?.start ?? 0,
    row: {
      id,
      mark: 'appointment' as const,
      time: time && beginsThen(time.start) ? hourOf(time.start, timeZone) : undefined,
      text: time && !beginsThen(time.start) ? `${title}, ${untilEnd(time.end, day, today, timeZone)}` : title,
      page: PAGES.AGENDA,
    },
  }));
  // Of the next one alone: for the others the traffic still has time to change.
  const leaving = next?.departure;
  const departure = leaving && {
    from: leaving.at,
    row: {
      id: 'departure',
      mark: 'departure' as const,
      time: beginsThen(leaving.at) ? hourOf(leaving.at, timeZone) : undefined,
      text: `${leavingOf(leaving, beginsThen(leaving.at), now, timeZone)} (${lengthOf(leaving.minutes)} in auto)`,
      page: PAGES.AGENDA,
    },
  };
  const days = report.weather?.days ?? [];
  const midnight = days.find(each => each.day === day)?.from ?? now;
  // The midnight after, and not a day later: when the clocks change, the day lasts an hour less or an hour more.
  const end = days.find(({ from }) => from > midnight)?.from ?? midnight + CONSTANTS.DAY_MS;
  const spell = wetSpells(report, Math.max(now, midnight), end).at(0);
  const falls = spell && {
    from: spell.from,
    row: {
      id: 'weather',
      mark: spell.condition,
      time: beginsThen(spell.from) ? hourOf(spell.from, timeZone) : undefined,
      text: `${capitalOf(CONSTANTS.CONDITIONS[spell.condition].word)} ${untilEnd(spell.to, day, today, timeZone)}`,
      page: PAGES.WEATHER,
    },
  };
  const wind = report.weather?.winds.find(({ from, to }) => to > Math.max(now, midnight) && from < end);
  const blows = wind && {
    from: wind.from,
    row: {
      id: 'wind',
      mark: 'wind' as const,
      time: beginsThen(wind.from) ? hourOf(wind.from, timeZone) : undefined,
      text: `Vento forte ${untilEnd(wind.to, day, today, timeZone)}`,
      page: PAGES.WEATHER,
    },
  };
  return [...appointments, ...[departure, falls, blows].filter(each => each !== undefined)]
    .sort((one, two) => one.from - two.from)
    .map(({ row }) => row);
}

/**
 * @param departure - when to leave for the next appointment of the list.
 * @param hasHour - whether its hour is beside the words: one of tonight, under tomorrow, is in them.
 * @param now - the moment it is.
 * @param timeZone - the time zone of the place.
 * @returns the words: `Si parte`, `Si parte stasera alle 23:45`, `È ora di partire`.
 */
function leavingOf(
  { at }: NonNullable<Appointment['departure']>,
  hasHour: boolean,
  now: number,
  timeZone: string,
): string {
  if (at <= now) return 'È ora di partire';
  return hasHour ? 'Si parte' : `Si parte stasera ${atHour(at, timeZone)}`;
}
