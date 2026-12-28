import { describe, expect, it } from 'vitest';
import type { KitchenAnswer } from '@models';
import { kitchenWordsOf, namesOf } from '../../app/helpers/kitchen-words.helper';
import { EGG, KITCHEN } from '../mocks/kitchen.mock';
import { ROME } from '../mocks/place.mock';
import { dinnerOfDishes, kitchenWith } from '../support/sample-kitchen';
import { atHourOf, isoAt, sampleReport } from '../support/sample-report';

/**
 * @param kitchen - what menu said, as the api writes it.
 * @param hour - an hour of the Monday of the samples.
 * @returns the sentence the page opens with at that hour.
 */
function said(kitchen: KitchenAnswer | undefined, hour = 10): string {
  const { lead, rest } = kitchenWordsOf(sampleReport({ kitchen }).kitchen, atHourOf(hour), ROME);
  return `${lead} ${rest}`.replaceAll('\u00a0', ' ');
}

describe('Given what there is to eat tonight', () => {
  it.each([
    ['two things', KITCHEN, 'Gnocchi al pesto. Mancano due cose.'],
    ['one', kitchenWith(['Patate', 'to_buy', 'gnocchi-al-pesto']), 'Gnocchi al pesto. Manca una cosa.'],
    [
      'the same one for its two dishes',
      kitchenWith(['Limoni', 'to_buy', 'gnocchi-al-pesto'], ['limoni', 'to_buy', 'spinaci-al-limone']),
      'Gnocchi al pesto. Manca una cosa.',
    ],
    [
      'the same one, once without its accent',
      kitchenWith(['Purè', 'to_buy', 'gnocchi-al-pesto'], ['Pure ', 'to_buy', 'spinaci-al-limone']),
      'Gnocchi al pesto. Manca una cosa.',
    ],
  ])('Then with %s to buy for it, it says so', (_case, kitchen, expected) => {
    expect.assertions(1);

    expect(said(kitchen)).toBe(expected);
  });

  it.each([
    [
      'things to buy for another day, or for none',
      kitchenWith(
        ['Orate', 'to_buy', 'orata-al-forno'],
        ['Caffè', 'to_buy'],
        ['caffè', 'to_buy'],
        ['Farina', 'to_check'],
      ),
      'Gnocchi al pesto. In lista ci sono due cose.',
    ],
    ['one of them', kitchenWith(['Caffè', 'to_buy']), 'Gnocchi al pesto. In lista c’è una cosa.'],
    [
      'something to look for at home, also for tonight',
      kitchenWith(['Farina', 'to_check', 'gnocchi-al-pesto']),
      'Gnocchi al pesto. Dai un’occhiata in dispensa.',
    ],
    ['nothing', kitchenWith(), 'Gnocchi al pesto. Niente da comprare.'],
  ])('Then with %s in the list, it never says that all is there', (_case, kitchen, expected) => {
    expect.assertions(1);

    expect(said(kitchen)).toBe(expected);
  });

  it.each([
    ['no dinner', dinnerOfDishes(), 'Stasera si improvvisa. Niente da comprare.'],
    ['a title that ends with a stop', dinnerOfDishes(' Zuppa di ceci. '), 'Zuppa di ceci. Niente da comprare.'],
    ['a title that asks', dinnerOfDishes('Chi ha detto zuppa?'), 'Chi ha detto zuppa? Niente da comprare.'],
    [
      'a long title',
      dinnerOfDishes('Lasagne con ragù di lenticchie, besciamella di mandorle e zucca al forno con il rosmarino'),
      'Lasagne con ragù di lenticchie, besciamella di… Niente da comprare.',
    ],
    ['no menu', undefined, 'Cena non è collegata. Serve l’app menu.'],
  ])('Then with %s it still is a sentence', (_case, kitchen, expected) => {
    expect.assertions(1);

    expect(said(kitchen)).toBe(expected);
  });

  it('Then nobody knows it before menu answers', () => {
    expect.assertions(1);

    expect(said({ address: KITCHEN.address, days: [], shopping: [] })).toBe(
      'Non so cosa si mangia. L’app menu non risponde.',
    );
  });

  it.each([
    ['ten minutes', { readAt: isoAt(10 - 10 / 60) }, 'Gnocchi al pesto. Mancano due cose.'],
    ['a quarter of an hour', { readAt: isoAt(9.75) }, 'Gnocchi al pesto. Spesa letta alle 9:45.'],
    // It told of seven days, the one it answered on included.
    ['six days', { readAt: isoAt(20 - 6 * 24), from: '2026-12-22' }, 'Gnocchi al pesto. Spesa letta martedì alle 20.'],
    [
      'seven days',
      { readAt: isoAt(20 - 7 * 24), from: '2026-12-21' },
      'Non so cosa si mangia. Ho letto il menu il 21 dicembre.',
    ],
  ])('Then when it has not answered for %s it says what still holds, and since when', (_case, change, expected) => {
    expect.assertions(1);

    expect(said({ ...KITCHEN, ...change })).toBe(expected);
  });

  it('Then of a day before the ones menu told of nobody knows: where one goes it can still be yesterday', () => {
    expect.assertions(1);

    expect(said({ ...KITCHEN, from: '2026-12-29' })).toBe('Non so cosa si mangia. Ho letto il menu alle 9:58.');
  });
});

describe('Given the names of what to buy', () => {
  it.each([
    ['one is enough', [{ ...EGG, pieces: 1 }], ['Uovo']],
    [
      'half of it is enough for each of two recipes',
      [
        { ...EGG, pieces: 0.5 },
        { ...EGG, pieces: 0.5 },
      ],
      ['Uovo'],
    ],
    [
      'two recipes need one each',
      [
        { ...EGG, pieces: 1 },
        { ...EGG, pieces: 1 },
      ],
      ['Uova'],
    ],
    ['one is enough, besides the ones nobody counted', [{ ...EGG, pieces: 1 }, EGG], ['Uovo']],
    ['nobody wrote how much', [EGG], ['Uova']],
    [
      'somebody wrote it by itself too',
      [
        { ...EGG, name: 'uovo', namePlural: undefined },
        { ...EGG, pieces: 4 },
      ],
      ['Uova'],
    ],
    ['it has one name alone', [{ ...EGG, name: 'Burro', namePlural: undefined }], ['Burro']],
    [
      'they are two things',
      [
        { ...EGG, pieces: 1 },
        { ...EGG, name: 'Burro', namePlural: undefined },
      ],
      ['Uovo', 'Burro'],
    ],
  ])('Then they are the ones menu writes, when %s', (_case, items, names) => {
    expect.assertions(1);

    expect(namesOf(items)).toEqual(names);
  });
});
