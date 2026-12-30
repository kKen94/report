import { CONSTANTS } from '@constants';

/**
 * @param text - a text.
 * @returns its words alone, in order, in small letters and without accents.
 */
export function plainWordsOf(text: string): string[] {
  const small = text.normalize('NFD').replaceAll(/\p{M}/gu, '').toLocaleLowerCase(CONSTANTS.LOCALE);
  return small.match(/[\p{L}\p{N}]+/gu) ?? [];
}
