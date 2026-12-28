import { BadRequestError, type FieldProblem } from '@models';
import { isDay } from './zoned-time.helper.ts';

/**
 * Refuses data that breaks the rules, with every problem at once, so that one more try is enough.
 *
 * The message carries them all, because an MCP caller reads the message alone; `errors` lists them by field too, in the
 * shape of a failed validation (helpers/to-http-error.helper.ts), for a page to show each beside its field.
 *
 * @param problems - the fields that break a rule; with none, nothing happens.
 * @throws BadRequestError when there is a problem.
 */
export function refuseProblems(problems: readonly FieldProblem[]): void {
  if (problems.length === 0) return;
  const validations: Record<string, string[]> = {};
  for (const { field, problem } of problems) (validations[field] ??= []).push(`${field} ${problem}`);
  throw new BadRequestError(problems.map(({ field, problem }) => `${field} ${problem}`).join('; '), { validations });
}

/**
 * Checks that a text, when it is there, holds something.
 *
 * @param field - where the text is.
 * @param text - the text; `null` or left out when there is none.
 * @returns the problem, in a list to spread; empty when there is none.
 */
export function blankProblems(field: string, text: string | null | undefined): FieldProblem[] {
  return text?.trim() === '' ? [{ field, problem: 'is blank: write it, or leave it out' }] : [];
}

/**
 * Checks that a text, when it is there, is not too long.
 *
 * @param field - where the text is.
 * @param text - the text; `null` or left out when there is none.
 * @param longest - how many characters it may have.
 * @returns the problem, in a list to spread; empty when there is none.
 */
export function lengthProblems(field: string, text: string | null | undefined, longest: number): FieldProblem[] {
  const length = text?.length ?? 0;
  return length > longest ? [{ field, problem: `has ${length} characters: ${longest} is the most` }] : [];
}

/**
 * Checks that a day, when it is there, is one of the calendar.
 *
 * @param field - where the day is.
 * @param day - the day; `null` or left out when there is none.
 * @returns the problem, in a list to spread; empty when there is none.
 */
export function dayProblems(field: string, day: string | null | undefined): FieldProblem[] {
  if (day === null || day === undefined || isDay(day)) return [];
  return [{ field, problem: `is ${JSON.stringify(day)}: write a day that exists, as YYYY-MM-DD` }];
}

/**
 * Checks that a day, when it is there, is one of the calendar that has not gone by: one that has is a mistake.
 *
 * @param field - where the day is.
 * @param day - the day; `null` or left out when there is none.
 * @param today - the day it is, there where the person is.
 * @returns the problem, in a list to spread; empty when there is none.
 */
export function aheadProblems(field: string, day: string | null | undefined, today: string): FieldProblem[] {
  const problems = dayProblems(field, day);
  if (day === null || day === undefined || problems.length > 0 || day >= today) return problems;
  return [{ field, problem: `is ${day}, which has gone by: today is ${today}` }];
}
