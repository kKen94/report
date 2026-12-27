import { CONSTANTS } from '@constants';
import type { Deadline, DeadlineRow } from '@models';
import { dateIn, daysBetween, inDays, weekdayOf } from './days.helper';
import { capitalOf, shortOf } from './words.helper';

/**
 * Lists the deadlines, each with how far its day is.
 *
 * @param deadlines - the deadlines, the nearest first.
 * @param today - the day it is, as `YYYY-MM-DD`.
 * @returns the rows, in the same order.
 */
export function deadlineRowsOf(deadlines: readonly Deadline[], today: string): DeadlineRow[] {
  return deadlines.map(({ id, title, day, note, done }) => ({
    id,
    title,
    detail: [done ? 'Fatta' : capitalOf(whenOf(day, today)), ...(note === undefined ? [] : [note])].join('. '),
    isDone: done,
  }));
}

/**
 * Writes the line on the tile of the deadlines.
 *
 * @param deadlines - the deadlines, the nearest first.
 * @param today - the day it is, as `YYYY-MM-DD`.
 * @returns the nearest one still to do, or that there is none.
 */
export function deadlineLineOf(deadlines: readonly Deadline[], today: string): string {
  const next = deadlines.find(({ done }) => !done);
  if (!next) return deadlines.length > 0 ? 'Tutto fatto' : 'Nessuna scadenza';
  const title = shortOf(next.title.trim(), CONSTANTS.AGENDA.TITLE_LETTERS);
  const days = daysBetween(today, next.day);
  return days < 0 ? `${title}, ${whenOf(next.day, today)}` : `${title} ${inDays(days)}`;
}

/**
 * @param day - the day of a deadline.
 * @param today - the day it is.
 * @returns how far it is: `oggi`, `tra 4 giorni, giovedì`, `tra 12 giorni, l’8 gennaio`, `scaduta da 3 giorni`.
 */
function whenOf(day: string, today: string): string {
  const days = daysBetween(today, day);
  if (days < -1) return `scaduta da ${-days} giorni`;
  if (days < 0) return 'scaduta ieri';
  if (days < 2) return inDays(days);
  return `${inDays(days)}, ${days < 7 ? weekdayOf(day) : dateIn(day, 'il')}`;
}
