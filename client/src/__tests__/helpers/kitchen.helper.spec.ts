import { describe, expect, it } from 'vitest';
import { kitchenPageOf } from '@helpers';
import type { KitchenPage } from '@models';
import { kitchenTileOf } from '../../app/helpers/kitchen.helper';
import { KITCHEN } from '../mocks/kitchen.mock';
import { dinnerOfDishes, kitchenWith } from '../support/sample-kitchen';
import { atHourOf, isoAt, sampleReport } from '../support/sample-report';

/**
 * @param part - a part of the page.
 * @returns its lines: the drawing, the title and the detail of each.
 */
function linesOf(part: KitchenPage['meals']): string[][] | undefined {
  return part?.rows.map(({ icon, title, detail }) => [icon, title, detail]);
}

describe('Given the page of the kitchen', () => {
  it('Then it has the dinner of the evening, with how long its longest dish takes, and the pages of menu', () => {
    expect.assertions(1);

    expect(kitchenPageOf(sampleReport({ kitchen: KITCHEN }), atHourOf(10))).toMatchObject({
      words: { lead: 'Gnocchi al pesto.', rest: 'Mancano due cose.' },
      fact: { title: '40 minuti', text: 'per due, con Spinaci al limone' },
      hasDinner: true,
      updated: 'Aggiornato alle\u00a09:58',
      links: {
        home: 'https://menu.test',
        shopping: 'https://menu.test/spesa',
        week: 'https://menu.test/settimana',
        recipe: 'https://menu.test/ricette/gnocchi-al-pesto',
      },
    });
  });

  it('Then what to buy is by the part of the shop, each thing once, and what to look for at home is apart', () => {
    expect.assertions(1);

    expect(linesOf(kitchenPageOf(sampleReport({ kitchen: KITCHEN }), atHourOf(10)).shopping)).toEqual([
      ['carrot', 'Frutta e verdura', 'Patate, Limoni'],
      // What is usually at home and has run out is on the shelves.
      ['basket', 'Scaffale', 'Olio, Caffè'],
      ['fish', 'Carne e pesce', 'Orate'],
      ['home', 'Da controllare in casa', 'Farina'],
    ]);
  });

  it.each([
    ['before', 14.9, [['sun', 'Insalata di farro', 'Oggi a pranzo']]],
    ['after', 15, []],
  ])('Then the lunch of today is there %s three', (_case, hour, lunch) => {
    expect.assertions(1);

    expect(linesOf(kitchenPageOf(sampleReport({ kitchen: KITCHEN }), atHourOf(hour)).meals)).toEqual([
      ...lunch,
      ['moon', 'Zuppa di ceci', 'Domani a cena'],
      ['sun', 'Pasta e fagioli', 'Giovedì a pranzo'],
      ['moon', 'Orata al forno, Patate arrosto', 'Giovedì a cena'],
    ]);
  });

  it('Then the days gone by are not there, when menu has not answered since', () => {
    expect.assertions(2);

    const page = kitchenPageOf(sampleReport({ kitchen: KITCHEN }), atHourOf(24 + 20));

    expect(linesOf(page.meals)).toEqual([
      ['sun', 'Pasta e fagioli', 'Giovedì a pranzo'],
      ['moon', 'Orata al forno, Patate arrosto', 'Giovedì a cena'],
    ]);
    expect(page).toMatchObject({
      words: { lead: 'Zuppa di ceci.' },
      fact: { title: '55 minuti', text: 'per quattro' },
      updated: 'Com’era ieri alle\u00a09:58',
    });
  });

  it.each([
    ['one person', dinnerOfDishes('Farinata'), 'per una persona'],
    ['two sides', dinnerOfDishes('Farinata', 'Cicoria', 'Finocchi'), 'per una persona, con Cicoria e Finocchi'],
    [
      'sides with long names',
      dinnerOfDishes('Farinata', 'Cicoria ripassata in padella', 'Finocchi gratinati al forno'),
      'per una persona, con Cicoria ripassata in padella e Finocchi…',
    ],
  ])('Then a dinner with %s says it next to its time', (_case, kitchen, text) => {
    expect.assertions(1);

    expect(kitchenPageOf(sampleReport({ kitchen }), atHourOf(10)).fact).toEqual({ title: '30 minuti', text });
  });

  it('Then with nothing planned the plate is empty, and there is no recipe to open', () => {
    expect.assertions(1);

    expect(kitchenPageOf(sampleReport({ kitchen: dinnerOfDishes() }), atHourOf(10))).toMatchObject({
      fact: undefined,
      hasDinner: false,
      shopping: { rows: [] },
      meals: { rows: [] },
      links: { recipe: undefined },
    });
  });

  it.each([
    ['menu has not answered yet', { readAt: undefined, days: [], shopping: [] }],
    ['it has not for a week', { readAt: isoAt(-24 * 7) }],
  ])('Then when %s there is nothing to list, and menu can be opened all the same', (_case, change) => {
    expect.assertions(2);
    const { readAt: _readAt, ...kitchen } = KITCHEN;
    const { readAt, ...rest } = change;

    const page = kitchenPageOf(
      sampleReport({ kitchen: { ...kitchen, ...rest, ...(readAt && { readAt }) } }),
      atHourOf(10),
    );

    expect(page).toMatchObject({ fact: undefined, hasDinner: false, shopping: undefined, meals: undefined });
    expect([page.links?.home, page.links?.recipe]).toEqual(['https://menu.test', undefined]);
  });

  it('Then without menu there is nothing but that', () => {
    expect.assertions(1);

    expect(kitchenPageOf(sampleReport(), atHourOf(10))).toEqual({
      words: { lead: 'Cena non è collegata.', rest: 'Serve l’app menu.' },
      fact: undefined,
      hasDinner: false,
      shopping: undefined,
      meals: undefined,
      updated: undefined,
      links: undefined,
    });
  });
});

describe('Given the tile of the kitchen', () => {
  it.each([
    ['a dinner', KITCHEN, { line: 'Gnocchi al pesto. Mancano due cose', hasDinner: true }],
    ['none', kitchenWith(), { line: 'Gnocchi al pesto. Niente da comprare', hasDinner: true }],
    ['nothing planned', dinnerOfDishes(), { line: 'Stasera si improvvisa. Niente da comprare', hasDinner: false }],
    ['no menu', undefined, { line: 'Nessun menu collegato', hasDinner: false }],
  ])('Then with %s it says the same as the page', (_case, kitchen, tile) => {
    expect.assertions(1);

    expect(kitchenTileOf(sampleReport({ kitchen }), atHourOf(10))).toEqual(tile);
  });
});
