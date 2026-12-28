import { CONSTANTS } from '@constants';
import type { FieldProblem, NewParcel, Parcel, ParcelDraft } from '@models';
import { aheadProblems, blankProblems, lengthProblems } from './field-problems.helper.ts';

/**
 * Checks what somebody tells of a parcel.
 *
 * @param draft - what they tell; what is left out is not checked.
 * @param today - the day it is, there where the person is.
 * @returns every field that breaks a rule; empty when there is none.
 */
export function parcelProblems(draft: ParcelDraft, today: string): FieldProblem[] {
  const { title, day, from, to, where, keptUntil, courier, code, note } = draft;
  const { TITLE_LENGTH, WHERE_LENGTH, COURIER_LENGTH, CODE_LENGTH, NOTE_LENGTH } = CONSTANTS.PARCELS;
  return [
    ...textProblems('title', title, TITLE_LENGTH),
    ...aheadProblems('day', day, today),
    ...hourProblems('from', from),
    ...hourProblems('to', to),
    ...textProblems('where', where, WHERE_LENGTH),
    ...aheadProblems('keptUntil', keptUntil, today),
    ...textProblems('courier', courier, COURIER_LENGTH),
    ...textProblems('code', code, CODE_LENGTH),
    ...textProblems('note', note, NOTE_LENGTH),
  ];
}

/**
 * Puts what somebody tells of a parcel over what was known of it.
 *
 * @param there - the parcel as it was; `null` for a new one.
 * @param draft - what they tell: what is left out stays as it was.
 * @param now - the moment they tell it.
 * @returns the parcel from now on. Of one that has arrived nothing changes any more, unless its id says that it had not.
 */
export function parcelAfter(there: Parcel | null, draft: ParcelDraft, now: Date): NewParcel {
  const { id, step, ...told } = draft;
  const { id: _id, ...held } = there ?? { id, ...CONSTANTS.PARCELS.UNKNOWN, title: told.title };
  if (held.arrivedAt !== null && (step === 'arrived' || id === undefined)) return held;
  const given = Object.fromEntries(Object.entries(told).filter(([, value]) => value !== undefined));
  // The hours are the ones of a day: with another one they are to be told again, and not when a mail only repeats it.
  const isAnotherDay = told.day !== undefined && told.day !== held.day;
  const parcel = { ...held, ...(isAnotherDay && { from: null, to: null }), ...given };
  if (step === 'arrived') return { ...parcel, arrivedAt: now };
  const over = step === 'ready' ? { day: null, from: null, to: null } : { keptUntil: null };
  return { ...parcel, ...over, step, arrivedAt: null };
}

/**
 * Checks the hours a parcel arrives between, once what is told is over what was known.
 *
 * @param parcel - the parcel, whole.
 * @returns every field that breaks a rule; empty when there is none.
 */
export function windowProblems({ day, from, to }: Pick<Parcel, 'day' | 'from' | 'to'>): FieldProblem[] {
  if (day === null && (from !== null || to !== null)) {
    return [{ field: 'day', problem: 'is missing: the hours need the day it arrives' }];
  }
  if (from === null || to === null || from < to) return [];
  return [{ field: 'to', problem: `is ${to}: it is the hour it arrives before, after from, which is ${from}` }];
}

/**
 * @param field - where the text is.
 * @param text - the text; `null` or left out when there is none.
 * @param longest - how many characters it may have.
 * @returns every rule it breaks, in a list to spread; empty when there is none.
 */
function textProblems(field: string, text: string | null | undefined, longest: number): FieldProblem[] {
  return [
    ...blankProblems(field, text),
    ...lengthProblems(field, text, longest),
    ...(CONSTANTS.PARCELS.WEB_ADDRESS.test((text ?? '').slice(0, longest))
      ? [
          {
            field,
            problem: 'has a web address, as those of false mails: take it out, and of a shop write its name alone',
          },
        ]
      : []),
  ];
}

/**
 * @param field - where the hour is.
 * @param hour - the hour; `null` or left out when there is none.
 * @returns the problem, in a list to spread; empty when there is none.
 */
function hourProblems(field: string, hour: string | null | undefined): FieldProblem[] {
  if (hour === null || hour === undefined || CONSTANTS.PARCELS.CLOCK.test(hour)) return [];
  return [{ field, problem: `is ${JSON.stringify(hour)}: write an hour of the day, as HH:MM` }];
}
