import { CONSTANTS } from '@constants';
import type { AgendaPage, Report } from '@models';
import { dayTitleOf, eventRowsOf, weekOf } from './agenda-rows.helper';
import { agendaOf } from './agenda.helper';
import { deadlineRowsOf } from './deadlines.helper';
import { oldReportOf, stoppedCalendarsOf } from './freshness.helper';
import { zoneOf } from './report.helper';
import { wallClockOf } from './wall-clock.helper';

/**
 * Makes the page of the agenda.
 *
 * @param report - the report.
 * @param now - the moment it is.
 * @param chosen - the day whose appointments to list; today, when it is none of the days of the week from now.
 * @returns the page, with every hour as it is in the place of the report.
 */
export function agendaPageOf(report: Report, now: number, chosen: string | undefined): AgendaPage {
  const timeZone = zoneOf(report);
  const { day: today, minutes } = wallClockOf(now, timeZone);
  const week = weekOf(report, today);
  const day = week.find(each => each.day === chosen)?.day ?? today;
  const old = report.calendars.length === 0 ? undefined : oldReportOf(report, now, timeZone);
  const events = eventRowsOf(report, day, now, timeZone);
  const leaves = events.some(({ departure }) => departure !== undefined);
  return {
    agenda: agendaOf(report, now, timeZone),
    minutes,
    week,
    day,
    dayTitle: dayTitleOf(day, today),
    events,
    empty: report.calendars.length === 0 ? 'Nessun calendario collegato.' : 'Nessun impegno in calendario.',
    notes: [
      ...(old === undefined ? [] : [old]),
      ...stoppedCalendarsOf(report, now, timeZone),
      ...(leaves ? [CONSTANTS.AGENDA.DEPARTURES_NOTE] : []),
    ],
    deadlines: deadlineRowsOf(report.deadlines, today),
  };
}
