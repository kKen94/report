import { describe, expect, it } from 'vitest';
import { capitalOf, degreesOf, freeTimeOf, shortOf } from '../../app/helpers/words.helper';

describe('Given the words helper', () => {
  it('Then a sentence begins with a capital letter, and nothing else changes', () => {
    expect.assertions(2);

    expect(capitalOf('è lunedì')).toBe('È lunedì');
    expect(capitalOf('')).toBe('');
  });

  it.each([
    ['a text that fits stays as it is', 'Mostra in centro', 16, 'Mostra in centro'],
    ['a longer one ends with a word', 'Mostra in centro', 12, 'Mostra in…'],
    ['a long word is cut', 'Supercalifragilistico', 10, 'Supercalif…'],
    ['a word that would leave too little is cut too', 'Il precipitevolissimevolmente', 12, 'Il precipite…'],
  ])('Then %s', (_case, text, letters, short) => {
    expect.assertions(1);

    expect(shortOf(text, letters)).toBe(short);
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
    [420, '7 ore libere'],
  ])('Then %i free minutes read %s', (minutes, text) => {
    expect.assertions(1);

    expect(freeTimeOf(minutes)).toBe(text);
  });
});
