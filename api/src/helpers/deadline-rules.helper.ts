import { CONSTANTS } from '@constants';
import type { DeadlineChanges, FieldProblem } from '@models';
import { aheadProblems, blankProblems, lengthProblems } from './field-problems.helper.ts';

/**
 * Checks what a deadline is about to hold.
 *
 * @param deadline - the fields to write; one left out is not checked.
 * @param today - the day it is, there where the person is.
 * @returns every field that breaks a rule; empty when there is none.
 */
export function deadlineProblems({ title, day, note }: DeadlineChanges, today: string): FieldProblem[] {
  const { TITLE_LENGTH, NOTE_LENGTH } = CONSTANTS.DEADLINES;
  return [
    ...blankProblems('title', title),
    ...lengthProblems('title', title, TITLE_LENGTH),
    ...aheadProblems('day', day, today),
    ...blankProblems('note', note),
    ...lengthProblems('note', note, NOTE_LENGTH),
  ];
}
