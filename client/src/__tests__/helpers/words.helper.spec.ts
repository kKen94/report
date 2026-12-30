import { describe, expect, it } from 'vitest';
import {
  aboutHoursOf,
  capitalOf,
  degreesOf,
  freeTimeOf,
  inLetters,
  lengthOf,
  shortOf,
  withStop,
} from '../../app/helpers/words.helper';

describe('Given the words helper', () => {
  it('Then a sentence begins with a capital letter, and nothing else changes', () => {
    expect.assertions(2);

    expect(capitalOf('è lunedì')).toBe('È lunedì');
    expect(capitalOf('')).toBe('');
  });

  it('Then a name that has its capital letter second keeps it there', () => {
    expect.assertions(1);

    expect(['iPad mini', 'eReader', 'èÈ'].map(capitalOf)).toEqual(['iPad mini', 'eReader', 'èÈ']);
  });

  it.each([
    ['a text that fits stays as it is', 'Mostra in centro', 16, 'Mostra in centro'],
    ['a longer one ends with a word', 'Mostra in centro', 12, 'Mostra in…'],
    ['a cut where a word ends keeps it', 'Mostra in centro', 9, 'Mostra in…'],
    ['a cut after a comma leaves it out', 'Mostra, in centro', 9, 'Mostra…'],
    ['a long word is cut', 'Supercalifragilistico', 10, 'Supercalif…'],
    ['a word that would leave too little is cut too', 'Il precipitevolissimevolmente', 12, 'Il precipite…'],
    ['half of the letters are too little', 'Pranzo precipitevolissimevolmente', 12, 'Pranzo preci…'],
  ])('Then %s', (_case, text, letters, short) => {
    expect.assertions(1);

    expect(shortOf(text, letters)).toBe(short);
  });

  it('Then a sentence ends with a full stop, or with the three dots of what was cut', () => {
    expect.assertions(1);

    expect(['Un guasto: Foto', 'Un guasto: Tapparelle e luci del…'].map(withStop)).toEqual([
      'Un guasto: Foto.',
      'Un guasto: Tapparelle e luci del…',
    ]);
  });

  it.each([
    [11, '11°'],
    [0, '0°'],
    [-2, '−2°'],
    [undefined, '–'],
  ])('Then a temperature of %s reads %s', (degrees, text) => {
    expect.assertions(1);

    expect(degreesOf(degrees)).toBe(text);
  });

  it.each([
    [1, 'Un minuto libero'],
    [25, '25 minuti liberi'],
    [60, 'Un’ora libera'],
    [89, 'Un’ora libera'],
    [90, 'Un’ora e mezza libera'],
    [120, 'Due ore libere'],
    [155, 'Due ore e mezza libere'],
    [360, 'Sei ore libere'],
    [420, 'Sette ore libere'],
  ])('Then %i free minutes read %s', (minutes, text) => {
    expect.assertions(1);

    expect(freeTimeOf(minutes)).toBe(text);
  });

  it('Then a number is in letters up to 24, and in digits after', () => {
    expect.assertions(1);

    expect([1, 7, 24, 25].map(inLetters)).toEqual(['una', 'sette', 'ventiquattro', '25']);
  });

  it.each([
    [0, 'pochi minuti', '0 minuti'],
    [1, 'pochi minuti', '1 minuto'],
    [20, 'mezz’ora', '20 minuti'],
    [60, 'un’ora', '1 ora'],
    [85, 'un’ora e mezza', '1 ora e\u00a025'],
    [552, 'nove ore', '9 ore e\u00a012'],
    [570, 'nove ore e mezza', '9 ore e\u00a030'],
    [1_440, 'ventiquattro ore', '24 ore'],
  ])('Then something of %i minutes lasts about %s, and exactly %s', (minutes, about, exactly) => {
    expect.assertions(2);

    expect(aboutHoursOf(minutes)).toBe(about);
    expect(lengthOf(minutes)).toBe(exactly);
  });
});
