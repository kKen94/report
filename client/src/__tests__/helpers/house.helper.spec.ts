import { describe, expect, it } from 'vitest';
import { CONSTANTS, PAUSES } from '@constants';
import { housePageOf } from '@helpers';
import type { WindowLight } from '@models';
import { houseTileOf, isHousePaused } from '../../app/helpers/house.helper';
import { HOUSE } from '../mocks/house.mock';
import { BOOK, BOOTS, LAMP } from '../mocks/parcel.mock';
import { TOWN } from '../mocks/place.mock';
import { houseWith } from '../support/sample-house';
import { atHourOf, isoAt, sampleReport } from '../support/sample-report';

describe('Given the page of the services at home', () => {
  it('Then each group is a window, dark when something in it is down', () => {
    expect.assertions(4);

    const page = housePageOf(sampleReport({ house: HOUSE }), atHourOf(10));

    expect(page).toMatchObject({
      words: { lead: 'Un guasto: Foto.' },
      windows: ['lit', 'lit', 'unlit'],
      fact: { title: '2 luci su 3', text: 'una finestra per servizio' },
      address: HOUSE.address,
    });
    expect(page.updated?.replaceAll('\u00a0', ' ')).toBe('Aggiornato alle 9:58');
    expect(page.services?.rows.map(({ icon, title, detail, light }) => [icon, title, detail, light])).toEqual([
      ['window', 'Musica', 'Tutto a posto', 'lit'],
      ['window', 'Luci', 'In manutenzione', 'lit'],
      ['window', 'Foto', 'Album non risponde da 42 minuti', 'unlit'],
    ]);
    // Two groups can have the same name.
    expect(new Set(page.services?.rows.map(({ id }) => id)).size).toBe(3);
  });

  it('Then one window alone is one light', () => {
    expect.assertions(2);
    const factOf = (state: 'up' | 'down'): string | undefined =>
      housePageOf(sampleReport({ house: houseWith({ Rete: [['Rete', state]] }) }), atHourOf(10)).fact?.title;

    expect(factOf('up')).toBe('1 luce su 1');
    expect(factOf('down')).toBe('0 luci su 1');
  });

  it('Then the window of what nobody checks says nothing, and the others are counted', () => {
    expect.assertions(2);
    const house = houseWith({ Musica: [['Radio', 'up']], Foto: [['Album', 'unwatched']] });

    const page = housePageOf(sampleReport({ house }), atHourOf(10));

    expect(page).toMatchObject({ windows: ['lit', 'unknown'], fact: { title: '1 luce su 2' } });
    expect(page.services?.rows.map(({ detail, light }) => [detail, light])).toEqual([
      ['Tutto a posto', 'lit'],
      ['Album senza controlli', 'unknown'],
    ]);
  });

  it('Then when the page has not answered for a while its windows say nothing, and the list is of then', () => {
    expect.assertions(3);

    const page = housePageOf(sampleReport({ house: HOUSE }), atHourOf(15));

    expect(page).toMatchObject({ windows: ['unknown', 'unknown', 'unknown'], fact: undefined });
    expect(page.updated?.replaceAll('\u00a0', ' ')).toBe('Com’era alle 9:58');
    expect(page.services?.rows.map(({ detail, light }) => [detail, light])).toEqual([
      ['Tutto a posto', 'unknown'],
      ['In manutenzione', 'unknown'],
      ['Album non risponde da 40 minuti', 'unknown'],
    ]);
  });

  it.each([
    ['no status page', undefined, undefined, undefined],
    ['one that has never answered', { address: HOUSE.address, groups: [] }, HOUSE.address, undefined],
    [
      'an empty one',
      { address: HOUSE.address, readAt: isoAt(9.99), groups: [] },
      HOUSE.address,
      'Aggiornato alle\u00a09:59',
    ],
  ])('Then with %s there is no list, and the house has its windows all the same', (_case, house, address, updated) => {
    expect.assertions(2);

    const page = housePageOf(sampleReport({ house }), atHourOf(10));

    expect(page).toMatchObject({ services: undefined, fact: undefined, address, updated });
    expect(page.windows).toEqual(Array.from({ length: CONSTANTS.HOUSE.WINDOWS }, () => 'unknown'));
  });
});

describe('Given the parcels, on the page of home', () => {
  it('Then they are listed with what is said of them, whether or not a status page is connected', () => {
    expect.assertions(2);
    const parcels = [BOOTS, LAMP];

    const alone = housePageOf(sampleReport({ parcels }), atHourOf(10));
    const beside = housePageOf(sampleReport({ parcels, house: HOUSE }), atHourOf(10));

    expect(alone).toMatchObject({
      words: { lead: 'Un\u00a0pacco oggi.', rest: 'Scarponi.' },
      hasBox: true,
      parcels: [{ title: 'Scarponi' }, { title: 'Lampada' }],
      address: undefined,
    });
    expect(beside).toMatchObject({
      words: { lead: 'Un guasto: Foto.' },
      hasBox: true,
      parcels: [{ title: 'Scarponi' }, { title: 'Lampada' }],
      address: HOUSE.address,
    });
  });

  it('Then their day is the one of the place: there it can be tomorrow already', () => {
    expect.assertions(1);
    const place = { ...TOWN, timeZone: 'Asia/Tokyo' };
    const boxAt = (hour: number): boolean =>
      housePageOf(sampleReport({ place, parcels: [BOOTS] }), atHourOf(hour)).hasBox;

    // Midnight in Tokyo is four in the afternoon in Rome.
    expect([boxAt(15.9), boxAt(16)]).toEqual([true, false]);
  });
});

describe('Given the tile of the services at home', () => {
  /**
   * @param change - what is different in the report.
   * @param hour - the hour it is.
   * @returns what the tile says, the sentence and then the lines, and what the house is drawn with.
   */
  const tileWith = (
    change: Parameters<typeof sampleReport>[0],
    hour = 10,
  ): { said: string; windows: readonly WindowLight[]; hasBox: boolean } => {
    const { words, details, windows, hasBox } = houseTileOf(sampleReport(change), atHourOf(hour));
    const said = [`${words.lead} ${words.rest}`, ...details].join(' | ').replaceAll('\u00a0', ' ');
    return { said, windows, hasBox };
  };

  it.each([
    ['all is well', houseWith({ Musica: [['Radio', 'up']] }), 10, 'Tutto funziona. Non c’è niente da fare.', ['lit']],
    ['something is down', HOUSE, 10, 'Un guasto: Foto. Il resto funziona.', ['lit', 'lit', 'unlit']],
    [
      'it was seen long ago',
      HOUSE,
      34,
      'Non so come sta casa. L’ho sentita ieri alle 9:58.',
      ['unknown', 'unknown', 'unknown'],
    ],
  ])('Then when %s it says so', (_case, house, hour, said, windows) => {
    expect.assertions(1);

    expect(tileWith({ house }, hour)).toEqual({ said, windows, hasBox: false });
  });

  it.each([
    ['all is well', houseWith({ Musica: [['Radio', 'up']] }), 10, [BOOK], 'Tutto funziona. Un pacco in arrivo.', false],
    ['something is down', HOUSE, 10, [BOOTS], 'Un guasto: Foto. Il resto funziona. | Un pacco oggi', true],
    [
      'it was seen long ago',
      HOUSE,
      15,
      [LAMP],
      'Non so come sta casa. L’ho sentita alle 9:58. | Un pacco da ritirare entro venerdì',
      false,
    ],
    ['nobody watches', undefined, 10, [BOOTS], 'Un pacco oggi. Scarponi.', true],
    [
      'it has arrived',
      undefined,
      10,
      [{ ...BOOTS, arrived: true }],
      'Nessun pacco in arrivo. Niente da aspettare.',
      true,
    ],
  ])('Then when %s it says once which parcel comes next', (_case, house, hour, parcels, said, hasBox) => {
    expect.assertions(1);

    expect(tileWith({ house, parcels }, hour)).toMatchObject({ said, hasBox });
  });

  it.each([
    [
      'a status page that has never answered',
      { house: { address: HOUSE.address, groups: [] } },
      'Non so come sta casa. Uptime Kuma non risponde.',
    ],
    ['no status page and no parcel', {}, 'Nessun pacco in arrivo. Niente da aspettare.'],
    ['nobody to write the parcels either', { assistant: false }, 'In pausa, in attesa di un’AI in casa.'],
  ])('Then with %s it says so', (_case, change, said) => {
    expect.assertions(1);

    expect(tileWith(change).said).toBe(said);
  });
});

describe('Given a home with nothing to show', () => {
  it.each([
    ['nothing connected, nothing written and nobody to write it', { assistant: false }, true],
    ['a status page', { assistant: false, house: HOUSE }, false],
    ['a parcel written before', { assistant: false, parcels: [BOOTS] }, false],
    ['an assistant', {}, false],
  ])('Then with %s it waits, or does not', (_case, change, isPaused) => {
    expect.assertions(2);
    const report = sampleReport(change);

    expect(isHousePaused(report)).toBe(isPaused);
    expect(housePageOf(report, atHourOf(10)).pause).toBe(isPaused ? PAUSES.HOUSE : undefined);
  });
});
