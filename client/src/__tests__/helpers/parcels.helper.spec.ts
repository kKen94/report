import { describe, expect, it } from 'vitest';
import type { Parcel } from '@models';
import { isBoxDay, parcelRowsOf, parcelWordsOf } from '../../app/helpers/parcels.helper';
import { MONDAY } from '../mocks/day.mock';
import { BOOK, BOOTS, LAMP } from '../mocks/parcel.mock';

/**
 * @param parcels - the parcels.
 * @returns what is said of them, as it is read; nothing when there is nothing to say.
 */
function said(...parcels: Parcel[]): string | undefined {
  const words = parcelWordsOf(parcels, MONDAY);
  return words && `${words.lead} ${words.rest}`.replaceAll('\u00a0', ' ');
}

describe('Given the list of the parcels', () => {
  it.each<[string, Partial<Parcel>, string]>([
    ['nobody knows when it arrives', {}, 'In viaggio'],
    ['it is only ordered', { step: 'ordered' }, 'Ordinato'],
    ['it arrives today', { step: 'out', day: '2026-12-28' }, 'In consegna. Arriva oggi'],
    ['it arrives in a while', { day: '2026-12-31' }, 'In viaggio. Arriva giovedì'],
    ['it arrives past a week', { day: '2027-01-08' }, 'In viaggio. Arriva l’8 gennaio'],
    ['it had to arrive', { day: '2026-12-27', from: '10:00' }, 'In viaggio. Doveva arrivare ieri'],
    [
      'the hours are known',
      { day: '2026-12-29', from: '09:30', to: '13:00' },
      'In viaggio. Arriva domani, tra le 9:30 e le 13',
    ],
    ['only the first hour is', { day: '2026-12-29', from: '10:00' }, 'In viaggio. Arriva domani, dopo le 10'],
    ['only the last one is', { day: '2026-12-29', to: '01:00' }, 'In viaggio. Arriva domani, entro l’1'],
    ['it is one past midnight', { day: '2026-12-29', to: '01:30' }, 'In viaggio. Arriva domani, entro l’1:30'],
    ['it waits', { step: 'ready' }, 'Pronto da ritirare'],
    ['it waits until a day', { step: 'ready', keptUntil: '2026-12-29' }, 'Da ritirare entro domani'],
    ['it waited until a day', { step: 'ready', keptUntil: '2026-12-25' }, 'Andava ritirato entro venerdì'],
    ['who brings it is known', { courier: 'Corriere Lento' }, 'In viaggio. Corriere Lento'],
    [
      'all is known',
      { courier: 'Corriere Lento', code: 'ABC', where: 'Edicola', note: 'Al portone' },
      'In viaggio. Edicola. Corriere Lento, ABC. Al portone',
    ],
    ['it has arrived', { arrived: true, day: '2026-12-28', note: 'Al portone' }, 'Arrivato'],
  ])('Then when %s it says so', (_case, change, detail) => {
    expect.assertions(1);

    const [row] = parcelRowsOf([{ ...BOOK, ...change }], MONDAY);

    expect(row?.detail.replaceAll('\u00a0', ' ')).toBe(detail);
  });

  it('Then the road has a step for each one made, and no road is left once it has arrived', () => {
    expect.assertions(2);
    const steps = ['ordered', 'sent', 'out', 'ready'] as const;

    const rows = parcelRowsOf([...steps.map(step => ({ ...BOOK, step })), { ...BOOK, arrived: true }], MONDAY);

    expect(rows.map(({ road }) => road)).toEqual([
      [true, false, false, false],
      [true, true, false, false],
      [true, true, true, false],
      [true, true, true, true],
      undefined,
    ]);
    expect(rows.map(({ isTicked }) => isTicked)).toEqual([false, false, false, false, true]);
  });
});

describe('Given what there is to know first of the parcels', () => {
  it.each<[string, Parcel[], string | undefined]>([
    ['none', [], undefined],
    ['only one that has arrived', [{ ...BOOTS, arrived: true }], undefined],
    ['one for today', [BOOTS, LAMP, BOOK], 'Un pacco oggi. Scarponi.'],
    ['two for today', [BOOTS, { ...BOOK, day: '2026-12-28' }, LAMP], 'Due pacchi oggi. Scarponi, Un libro.'],
    ['one for a day after', [{ ...BOOTS, day: '2026-12-31' }, BOOK], 'Un pacco tra 3 giorni. Scarponi.'],
    [
      'some whose names are not written as words',
      [
        { ...BOOTS, title: 'eReader' },
        { ...BOOTS, title: 'Cavo 12 V.' },
      ],
      'Due pacchi oggi. eReader, Cavo 12 V.',
    ],
    ['one that is late', [{ ...BOOTS, day: '2026-12-27' }], 'Un pacco in ritardo. Scarponi.'],
    ['one that is late and one for today', [{ ...BOOK, day: '2026-12-24' }, BOOTS], 'Un pacco oggi. Scarponi.'],
    [
      'one that is late and one to pick up by today',
      [
        { ...BOOK, day: '2026-12-24' },
        { ...LAMP, keptUntil: '2026-12-28' },
      ],
      'Un pacco da ritirare entro oggi. Lampada.',
    ],
    [
      'one kept until yesterday and one for tomorrow',
      [
        { ...LAMP, keptUntil: '2026-12-27' },
        { ...BOOTS, day: '2026-12-29' },
      ],
      'Un pacco domani. Scarponi.',
    ],
    [
      'one that is late and one nobody knows when',
      [{ ...BOOTS, day: '2026-12-27' }, BOOK],
      'Un pacco in ritardo. Scarponi.',
    ],
    ['one nobody knows when', [BOOK], 'Un pacco in arrivo. Un libro.'],
    ['one to pick up', [LAMP, BOOK], 'Un pacco da ritirare entro venerdì. Lampada.'],
    ['one kept until who knows when', [{ ...BOOK, step: 'ready' }], 'Un pacco da ritirare. Un libro.'],
    ['one kept until yesterday', [{ ...LAMP, keptUntil: '2026-12-27' }], 'Un pacco da ritirare. Lampada.'],
    [
      'one with a name that is a page long',
      [{ ...BOOK, title: `lampada ${'molto '.repeat(20)}bella` }],
      `Un pacco in arrivo. Lampada ${'molto '.repeat(7)}molto…`,
    ],
  ])('Then with %s it says so', (_case, parcels, expected) => {
    expect.assertions(1);

    expect(said(...parcels)).toBe(expected);
  });

  it.each<[string, Parcel[], boolean]>([
    ['one that arrives today', [BOOTS], true],
    ['one that has arrived', [{ ...BOOK, arrived: true }], true],
    ['one picked up today', [{ ...LAMP, arrived: true }], true],
    ['one for tomorrow', [{ ...BOOTS, day: '2026-12-29' }], false],
    ['one that arrives today where it is picked up', [{ ...BOOTS, where: 'Edicola' }], false],
    ['one to pick up and one nobody knows when', [LAMP, BOOK], false],
    ['none', [], false],
  ])('Then with %s there is a box at the door: %#', (_case, parcels, hasBox) => {
    expect.assertions(1);

    expect(isBoxDay(parcels, MONDAY)).toBe(hasBox);
  });
});
