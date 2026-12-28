import { describe, expect, it } from 'vitest';
import type { KitchenAnswer } from '@models';
import { kitchenWordsOf } from '../../app/helpers/kitchen-words.helper';
import { KITCHEN } from '../mocks/kitchen.mock';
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
  ])('Then with %s to buy for it, it says so', (_case, kitchen, expected) => {
    expect.assertions(1);

    expect(said(kitchen)).toBe(expected);
  });

  it.each([
    [
      'things to buy for another day, or for none',
      kitchenWith(['Orate', 'to_buy', 'orata-al-forno'], ['Caffè', 'to_buy'], ['Farina', 'to_check']),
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

  it('Then nobody knows it before menu answers, nor after the days it told of', () => {
    expect.assertions(3);
    const { readAt: _readAt, ...silent } = KITCHEN;

    expect(said({ ...silent, days: [], shopping: [] })).toBe('Non so cosa si mangia. L’app menu non risponde.');
    // It told of seven days, the one it answered on included.
    expect(said({ ...KITCHEN, readAt: isoAt(20 - 6 * 24) })).toBe('Gnocchi al pesto. Mancano due cose.');
    expect(said({ ...KITCHEN, readAt: isoAt(20 - 7 * 24) })).toBe(
      'Non so cosa si mangia. Ho letto il menu il 21 dicembre.',
    );
  });
});
