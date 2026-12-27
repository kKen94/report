import { CONSTANTS } from '@constants';

/**
 * @param text - a text.
 * @returns it with a capital letter at the beginning.
 */
export function capitalOf(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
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
  const start = text.slice(0, letters);
  const lastSpace = start.lastIndexOf(' ');
  return `${(lastSpace > letters / 2 ? start.slice(0, lastSpace) : start).trimEnd()}…`;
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
  return `${capitalOf(CONSTANTS.HOURS_IN_LETTERS[hours] ?? String(hours))} ore${half} libere`;
}
