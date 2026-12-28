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
function linesOf(part: KitchenPage['shopping']): string[][] | undefined {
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
      ['carrot', 'Frutta e verdura', 'Patate, Limone'],
      // What is usually at home and has run out is on the shelves.
      ['basket', 'Scaffale', 'Olio, Caffè'],
      ['fish', 'Carne e pesce', 'Orate'],
      ['home', 'Da controllare in casa', 'Farina'],
    ]);
  });

  it('Then each part of the shop has its name and its drawing, in the order of the shop', () => {
    expect.assertions(1);
    const aisles = [
      'asian_shop',
      'not_bought',
      'at_home',
      'shelf',
      'meat_and_fish',
      'dairy_and_eggs',
      'produce',
    ] as const;
    const shopping = aisles.map(aisle => ({ name: aisle, aisle, status: 'to_buy' as const }));

    const page = kitchenPageOf(sampleReport({ kitchen: { ...KITCHEN, shopping } }), atHourOf(10));

    expect(linesOf(page.shopping)).toEqual([
      ['carrot', 'Frutta e verdura', 'produce'],
      ['egg', 'Latticini, formaggi e uova', 'dairy_and_eggs'],
      ['basket', 'Scaffale', 'not_bought, at_home, shelf'],
      ['fish', 'Carne e pesce', 'meat_and_fish'],
      ['bowl', 'Negozio asiatico', 'asian_shop'],
    ]);
  });

  it.each([
    ['what has run out at home goes with the same thing for another recipe', 'at_home'],
    ['a thing that two recipes look for in two places is in one', 'shelf'],
  ] as const)('Then %s', (_case, aisle) => {
    expect.assertions(1);
    const shopping = [
      { name: 'Burro', aisle, status: 'to_buy' as const },
      { name: 'burro', aisle: 'dairy_and_eggs' as const, status: 'to_buy' as const },
    ];

    const page = kitchenPageOf(sampleReport({ kitchen: { ...KITCHEN, shopping } }), atHourOf(10));

    expect(linesOf(page.shopping)).toEqual([['egg', 'Latticini, formaggi e uova', 'Burro']]);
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

  it('Then a dinner takes as long as its longest dish, whichever it is', () => {
    expect.assertions(1);

    expect(kitchenPageOf(sampleReport({ kitchen: KITCHEN }), atHourOf(3 * 24 + 10)).fact).toEqual({
      title: '1 ora',
      text: 'per sei, con Patate arrosto',
    });
  });

  it.each([
    ['the last day but one', 5, 'Per i prossimi giorni non c’è ancora niente.'],
    ['the last day', 6, 'Dei prossimi giorni non so ancora niente.'],
  ])('Then on %s menu told of there is what it said, and what is known of the next ones', (_case, day, empty) => {
    expect.assertions(1);

    expect(kitchenPageOf(sampleReport({ kitchen: dinnerOfDishes() }), atHourOf(day * 24 + 10))).toMatchObject({
      shopping: { rows: [] },
      meals: { rows: [], empty },
    });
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
    ['menu has not answered yet', { address: KITCHEN.address, days: [], shopping: [] }],
    ['it has not for a week', { ...KITCHEN, readAt: isoAt(-24 * 7), from: '2026-12-21' }],
  ])('Then when %s there is nothing to list, and menu can be opened all the same', (_case, kitchen) => {
    expect.assertions(2);

    const page = kitchenPageOf(sampleReport({ kitchen }), atHourOf(10));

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
    [
      'a long name',
      dinnerOfDishes('Lasagne con ragù di lenticchie e besciamella di mandorle'),
      { line: 'Lasagne con ragù di lenticchie e besciamella di… Niente da comprare', hasDinner: true },
    ],
    [
      'an old list',
      { ...KITCHEN, readAt: isoAt(-14) },
      { line: 'Gnocchi al pesto. Spesa letta ieri alle\u00a010', hasDinner: true },
    ],
    ['no menu', undefined, { line: 'Nessun menu collegato', hasDinner: false }],
  ])('Then with %s it says the same as the page', (_case, kitchen, tile) => {
    expect.assertions(1);

    expect(kitchenTileOf(sampleReport({ kitchen }), atHourOf(10))).toEqual(tile);
  });
});
