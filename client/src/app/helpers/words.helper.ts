import { CONSTANTS } from '@constants';

/**
 * @param text - a text.
 * @returns it with a capital letter at the beginning; as it is, when it begins with a name such as `iPad`.
 */
export function capitalOf(text: string): string {
  return CONSTANTS.CAPITAL_SECOND.test(text) ? text : text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Shortens a text that would take a whole page, at the end of a word.
 *
 * @param text - the text.
 * @param letters - the most letters it may have.
 * @returns the text, or its beginning with three dots.
 */
export function shortOf(text: string, letters: number): string {
  if (text.length <= letters) return text;
  // With the letter after them, which says whether a word ends there.
  const words = text.slice(0, letters + 1).replace(/[\s,;:]+[^\s,;:]*$/, '');
  return `${words.length > letters / 2 && words.length <= letters ? words : text.slice(0, letters)}…`;
}

/**
 * Ends a sentence.
 *
 * @param text - the sentence, still without its full stop.
 * @returns it with the full stop; as it is, when what it ends with was cut, and has its three dots.
 */
export function withStop(text: string): string {
  return text.endsWith('…') ? text : `${text}.`;
}

/**
 * @param degrees - a temperature, in whole degrees; nothing when it is not known.
 * @returns it with its sign, `−2°`; a dash for one nobody knows, which is never a zero.
 */
export function degreesOf(degrees: number | undefined): string {
  return degrees === undefined ? '–' : `${String(degrees).replace('-', '−')}°`;
}

/**
 * Says how much time is free.
 *
 * @param minutes - the minutes, from 1 to six hours.
 * @returns the time, as it opens a sentence: `Due ore e mezza libere`, `Un’ora libera`, `25 minuti liberi`.
 */
export function freeTimeOf(minutes: number): string {
  if (minutes < 60) return minutes === 1 ? 'Un minuto libero' : `${minutes} minuti liberi`;
  const halves = Math.floor(minutes / 30);
  const hours = Math.floor(halves / 2);
  const half = halves % 2 === 1 ? ' e mezza' : '';
  if (hours === 1) return `Un’ora${half} libera`;
  return `${capitalOf(inLetters(hours))} ore${half} libere`;
}

/**
 * @param count - how many hours, or nights.
 * @returns it as a sentence writes it: in letters up to 24, `sei`, and in digits after.
 */
export function inLetters(count: number): string {
  return CONSTANTS.NUMBERS_IN_LETTERS[count] ?? String(count);
}

/**
 * Says how long something lasts, as a sentence does: to the half hour.
 *
 * @param minutes - the minutes, up to a day.
 * @returns the time: `sei ore e mezza`, `un’ora`, `mezz’ora`, `pochi minuti`.
 */
export function aboutHoursOf(minutes: number): string {
  const halves = Math.round(minutes / 30);
  if (halves < 2) return halves === 1 ? 'mezz’ora' : 'pochi minuti';
  const hours = Math.floor(halves / 2);
  const half = halves % 2 === 1 ? ' e mezza' : '';
  return hours === 1 ? `un’ora${half}` : `${inLetters(hours)} ore${half}`;
}

/**
 * Writes how long something lasts, to the minute.
 *
 * @param minutes - the minutes.
 * @returns the time: `9 ore e 12`, `1 ora`, `30 minuti`. On a narrow page it breaks before the `e`, never after it.
 */
export function lengthOf(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return rest === 1 ? '1 minuto' : `${rest} minuti`;
  return `${hours} ${hours === 1 ? 'ora' : 'ore'}${rest > 0 ? ` e\u00a0${rest}` : ''}`;
}
