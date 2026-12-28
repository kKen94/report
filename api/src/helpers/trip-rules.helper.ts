import { CONSTANTS } from '@constants';
import type { FieldProblem, Stay, TripDraft } from '@models';
import { blankProblems, dayProblems, lengthProblems } from './field-problems.helper.ts';
import { daysBetween, isDay } from './zoned-time.helper.ts';

/**
 * Checks what a trip is about to hold.
 *
 * @param trip - the trip, whole.
 * @param earliestEnd - the day it cannot end before: today, or the end it had already.
 * @returns every field that breaks a rule; empty when there is none.
 */
export function tripProblems(trip: Omit<TripDraft, 'placeId'>, earliestEnd: string): FieldProblem[] {
  const { name, firstDay, lastDay, note, stays } = trip;
  const { NAME_LENGTH, NOTE_LENGTH, STAYS } = CONSTANTS.TRIPS;
  const days = [...dayProblems('firstDay', firstDay), ...dayProblems('lastDay', lastDay)];
  return [
    ...blankProblems('name', name),
    ...lengthProblems('name', name, NAME_LENGTH),
    ...(days.length > 0 ? days : lengthOfTripProblems(trip, earliestEnd)),
    ...blankProblems('note', note),
    ...lengthProblems('note', note, NOTE_LENGTH),
    ...(stays.length > STAYS.MOST
      ? [{ field: 'stays', problem: `are ${stays.length}: ${STAYS.MOST} is the most` }]
      : []),
    ...stays.flatMap((stay, index) => stayProblems(stay, `stays.${index}`, days.length === 0 ? trip : null)),
  ];
}

/**
 * @param trip - the first day and the last, both of the calendar.
 * @param earliestEnd - the day it cannot end before.
 * @returns the problem, in a list to spread; empty when there is none.
 */
function lengthOfTripProblems(
  { firstDay, lastDay }: Pick<TripDraft, 'firstDay' | 'lastDay'>,
  earliestEnd: string,
): FieldProblem[] {
  if (lastDay < firstDay)
    return [{ field: 'lastDay', problem: `is ${lastDay}, before firstDay, which is ${firstDay}` }];
  if (lastDay < earliestEnd) {
    return [{ field: 'lastDay', problem: `is ${lastDay}, which has gone by: it cannot be before ${earliestEnd}` }];
  }
  const length = daysBetween(firstDay, lastDay) + 1;
  const { LONGEST_DAYS } = CONSTANTS.TRIPS;
  if (length <= LONGEST_DAYS) return [];
  return [
    { field: 'lastDay', problem: `makes a trip of ${length} days, and ${LONGEST_DAYS} is the most: check the year` },
  ];
}

/**
 * @param stay - a place to sleep.
 * @param at - where it is in the trip, such as `stays.0`.
 * @param trip - the days of the trip; `null` when they are not days.
 * @returns every field that breaks a rule; empty when there is none.
 */
function stayProblems(
  { name, where, from, to, cancelBy, note }: Stay,
  at: string,
  trip: Pick<TripDraft, 'firstDay' | 'lastDay'> | null,
): FieldProblem[] {
  const { NAME_LENGTH, WHERE_LENGTH, NOTE_LENGTH } = CONSTANTS.TRIPS.STAYS;
  const isInside = (day: string): boolean => trip === null || (trip.firstDay <= day && day <= trip.lastDay);
  const outside = (field: string, day: string): FieldProblem[] =>
    isDay(day) && !isInside(day)
      ? [{ field: `${at}.${field}`, problem: `is ${day}, out of the days of the trip` }]
      : [];
  return [
    ...blankProblems(`${at}.name`, name),
    ...lengthProblems(`${at}.name`, name, NAME_LENGTH),
    ...blankProblems(`${at}.where`, where),
    ...lengthProblems(`${at}.where`, where, WHERE_LENGTH),
    ...dayProblems(`${at}.from`, from),
    ...outside('from', from),
    ...dayProblems(`${at}.to`, to),
    ...outside('to', to),
    ...(isDay(from) && isDay(to) && to <= from
      ? [{ field: `${at}.to`, problem: `is ${to}: it is the day they leave, after from, which is ${from}` }]
      : []),
    ...dayProblems(`${at}.cancelBy`, cancelBy),
    ...(isDay(from) && cancelBy !== null && isDay(cancelBy) && cancelBy > from
      ? [{ field: `${at}.cancelBy`, problem: `is ${cancelBy}, after the stay begins, on ${from}` }]
      : []),
    ...blankProblems(`${at}.note`, note),
    ...lengthProblems(`${at}.note`, note, NOTE_LENGTH),
  ];
}
