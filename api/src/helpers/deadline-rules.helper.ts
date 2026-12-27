import { CONSTANTS } from '@constants';
import type { DeadlineChanges, FieldProblem } from '@models';
import { blankProblems, lengthProblems } from './field-problems.helper.ts';
import { isDay } from './zoned-time.helper.ts';

/**
 * Checks what a deadline is about to hold.
 *
 * @param deadline - the fields to write; one left out is not checked.
 * @param today - the day it is, there where the person is: something to do by a day gone by is a mistake in the day.
 * @returns every field that breaks a rule; empty when there is none.
 */
export function deadlineProblems({ title, day, note }: DeadlineChanges, today: string): FieldProblem[] {
  const { TITLE_LENGTH, NOTE_LENGTH } = CONSTANTS.DEADLINES;
  return [
    ...blankProblems('title', title),
    ...lengthProblems('title', title, TITLE_LENGTH),
    ...dayProblems(day, today),
    ...blankProblems('note', note),
    ...lengthProblems('note', note, NOTE_LENGTH),
  ];
}

/**
 * @param day - the last day to do it, if it is given.
 * @param today - the day it is.
 * @returns the problem, in a list to spread; empty when there is none.
 */
function dayProblems(day: string | undefined, today: string): FieldProblem[] {
  if (day === undefined) return [];
  if (!isDay(day))
    return [{ field: 'day', problem: `is ${JSON.stringify(day)}: write a day that exists, as YYYY-MM-DD` }];
  return day < today ? [{ field: 'day', problem: `is ${day}, which has gone by: today is ${today}` }] : [];
}
