import { describe, expect, it } from 'vitest';
import { CONSTANTS } from '@constants';
import type { HouseAnswer, Sentence } from '@models';
import { groupLineOf, houseWordsOf } from '../../app/helpers/house-words.helper';
import { HOUSE } from '../mocks/house.mock';
import { ROME } from '../mocks/place.mock';
import { houseWith } from '../support/sample-house';
import { atHourOf, isoAt, sampleReport } from '../support/sample-report';

/**
 * @param house - the services, as the api writes them.
 * @param hour - the hour it is.
 * @param next - what is on its way.
 * @returns the sentence, as it is read.
 */
function said(house: HouseAnswer | undefined, hour = 10, next?: Sentence): string {
  const { lead, rest } = houseWordsOf(sampleReport({ house }).house, atHourOf(hour), ROME, next);
  return `${lead} ${rest}`.replaceAll('\u00a0', ' ');
}

describe('Given the services at home', () => {
  it.each([
    ['all well', houseWith({ Musica: [['Radio', 'up']] }), 'Tutto funziona. Non c’è niente da fare.'],
    ['one worked on', houseWith({ Musica: [['Radio', 'maintenance']] }), 'Tutto funziona. Non c’è niente da fare.'],
    [
      'one that nobody checks',
      houseWith({ Musica: [['Radio', 'unwatched']], Foto: [['Album', 'up']] }),
      'Tutto funziona. Non c’è niente da fare.',
    ],
    [
      'nothing that anybody checks',
      houseWith({ Musica: [['Radio', 'unwatched']], Foto: [['Album', 'unwatched']] }),
      'Non so come sta casa. Uptime Kuma non controlla più i servizi.',
    ],
    ['one group down', HOUSE, 'Un guasto: Foto. Il resto funziona.'],
    [
      'two groups down',
      houseWith({
        Foto: [['Album', 'down']],
        Musica: [
          ['Radio', 'down'],
          ['Dischi', 'up'],
        ],
      }),
      'Due guasti: Foto e Musica. Il resto funziona.',
    ],
    [
      'more',
      houseWith({ A: [['a', 'down']], B: [['b', 'down']], C: [['c', 'down']], D: [['d', 'up']] }),
      'Tre guasti in casa. Il resto funziona.',
    ],
    [
      'everything down',
      houseWith({ Foto: [['Album', 'down']], Musica: [['Radio', 'down']] }),
      'È tutto fermo. Guarda prima la rete.',
    ],
    [
      'a long name',
      houseWith({ 'Tapparelle e luci del piano di sopra': [['Hub', 'down']], Foto: [['Album', 'up']] }),
      'Un guasto: Tapparelle e luci del…. Il resto funziona.',
    ],
    ['nothing in the page', houseWith({}), 'La pagina di stato è vuota. Aggiungi i servizi da guardare.'],
    ['no page', undefined, 'Casa non è collegata. Serve una pagina di stato.'],
  ])('Then with %s it says so', (_case, house, expected) => {
    expect.assertions(1);

    expect(said(house)).toBe(expected);
  });

  it.each([
    ['all well', houseWith({ Musica: [['Radio', 'up']] }), 'Tutto funziona. Un pacco domani.'],
    ['one down', HOUSE, 'Un guasto: Foto. Il resto funziona.'],
    ['nothing in the page', houseWith({}), 'La pagina di stato è vuota. Aggiungi i servizi da guardare.'],
    ['no page', undefined, 'Un pacco domani. Scarponi.'],
  ])('Then with %s a parcel is told when there is nothing worse', (_case, house, expected) => {
    expect.assertions(1);

    expect(said(house, 10, { lead: 'Un pacco domani.', rest: 'Scarponi.' })).toBe(expected);
  });

  it('Then what the page said ten minutes ago still holds, and what it said before does not', () => {
    expect.assertions(3);
    const tenMinutes = CONSTANTS.HOUSE.FRESH_MS / CONSTANTS.HOUR_MS;
    const house = { ...HOUSE, readAt: isoAt(10) };

    expect(said(house, 10 + tenMinutes)).toBe('Un guasto: Foto. Il resto funziona.');
    expect(said(house, 10 + tenMinutes + 1 / 60)).toBe('Non so come sta casa. L’ho sentita alle 10.');
    expect(said({ address: HOUSE.address, groups: [] })).toBe('Non so come sta casa. Uptime Kuma non risponde.');
  });
});

describe('Given a group of the services', () => {
  /**
   * @param services - its services.
   * @param name - its name.
   * @returns what is said of it at ten.
   */
  const lineOf = (services: Parameters<typeof houseWith>[0][string], name = 'Foto'): string => {
    const [group] = sampleReport({ house: houseWith({ [name]: services }) }).house?.groups ?? [];
    return group === undefined ? '' : groupLineOf(group, atHourOf(10), ROME).replaceAll('\u00a0', ' ');
  };

  it.each([
    [
      [
        ['Album', 'up'],
        ['Copie', 'up'],
      ],
      'Tutto a posto',
    ],
    [
      [
        ['Album', 'maintenance'],
        ['Copie', 'up'],
      ],
      'Album in manutenzione',
    ],
    [
      [
        ['Album', 'maintenance'],
        ['Copie', 'maintenance'],
      ],
      '2 in manutenzione',
    ],
    [
      [
        ['Album', 'down'],
        ['Copie', 'maintenance'],
      ],
      'Album non risponde',
    ],
    [
      [
        ['Album', 'down'],
        ['Copie', 'down'],
        ['Volti', 'up'],
      ],
      'Album e Copie non rispondono',
    ],
    [
      [
        ['Album', 'down'],
        ['Copie', 'down'],
        ['Volti', 'down'],
        ['Mappe', 'up'],
      ],
      '3 su 4 non rispondono',
    ],
    [[['Foto', 'down']], 'Non risponde'],
    [[['Foto', 'maintenance']], 'In manutenzione'],
    [[['Foto', 'unwatched']], 'Senza controlli'],
    [
      [
        ['Album', 'unwatched'],
        ['Copie', 'up'],
      ],
      'Album senza controlli',
    ],
    [
      [
        ['Album', 'maintenance'],
        ['Copie', 'unwatched'],
        ['Volti', 'unwatched'],
      ],
      'Album in manutenzione, 2 senza controlli',
    ],
    [
      [
        ['Foto', 'down'],
        ['Copie', 'up'],
      ],
      'Foto non risponde',
    ],
  ] as const)('Then of %j it says «%s»', (services, expected) => {
    expect.assertions(1);

    expect(lineOf(services)).toBe(expected);
  });

  it.each([
    [10 - 1 / 60, 'da poco'],
    [10 - 2 / 60, 'da 2 minuti'],
    [10 - 59 / 60, 'da 59 minuti'],
    [9, 'da un’ora'],
    [8 + 1 / 60, 'da un’ora'],
    [8, 'da 2 ore'],
    [-13, 'da 23 ore'],
    [-14, 'da ieri'],
    [-39, 'da sabato'],
    [-24 * 5, 'da mercoledì'],
    [-24 * 7, 'dal 21 dicembre'],
  ])('Then of one down since the hour %f it says «%s»', (hour, howLong) => {
    expect.assertions(1);

    expect(lineOf([['Album', 'down', isoAt(hour)]])).toBe(`Album non risponde ${howLong}`);
  });
});
