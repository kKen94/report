import { CONSTANTS, PAUSES } from '@constants';
import type { AgendaPage, Report } from '@models';
import { eventRowsOf, weekOf } from './agenda-rows.helper';
import { agendaOf } from './agenda.helper';
import { dayTitleOf } from './days.helper';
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
  const isConnected = report.calendars.length > 0;
  const old = isConnected ? oldReportOf(report, now, timeZone) : undefined;
  const events = eventRowsOf(report, day, now, timeZone);
  const leaves = events.some(({ departure }) => departure !== undefined);
  return {
    isConnected,
    agenda: agendaOf(report, now, timeZone),
    minutes,
    week,
    day,
    dayTitle: dayTitleOf(day, today),
    events,
    empty: isConnected ? 'Nessun impegno in calendario.' : 'Nessun calendario collegato.',
    notes: [
      ...(old === undefined ? [] : [old]),
      ...stoppedCalendarsOf(report, now, timeZone),
      ...(leaves ? [CONSTANTS.AGENDA.DEPARTURES_NOTE] : []),
    ],
    deadlines: deadlineRowsOf(report.deadlines, today),
    noDeadlines: noDeadlinesOf(report.hasAssistant, isConnected),
  };
}

/**
 * Says how to have a deadline, when there is none.
 *
 * @param hasAssistant - whether an assistant can write one.
 * @param isConnected - whether a calendar is connected, where one can be written until then.
 * @returns the line.
 */
function noDeadlinesOf(hasAssistant: boolean, isConnected: boolean): string {
  const { DEADLINES, IN_CALENDAR, NO_CALENDAR } = PAUSES;
  if (hasAssistant) return CONSTANTS.AGENDA.NO_DEADLINES;
  return `${DEADLINES} ${isConnected ? IN_CALENDAR : NO_CALENDAR}`;
}
