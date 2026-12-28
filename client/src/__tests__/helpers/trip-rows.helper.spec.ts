import { describe, expect, it } from 'vitest';
import type { InfoRow, ReportAnswer, RowSection } from '@models';
import { tripSectionsOf } from '../../app/helpers/trip-rows.helper';
import { MONDAY } from '../mocks/day.mock';
import { ROME } from '../mocks/place.mock';
import { TRIP, TRIP_GOING_ON } from '../mocks/trip.mock';
import { appointment, atHourOf, sampleReport } from '../support/sample-report';

/**
 * @param change - what is different in the report.
 * @returns the parts of the page of its trips.
 */
function sectionsOf(change: Partial<ReportAnswer>): RowSection[] {
  const report = sampleReport(change);
  const [first, ...later] = report.trips;
  return first ? tripSectionsOf(report, [first, ...later], atHourOf(10), MONDAY, ROME) : [];
}

/**
 * @param sections - the parts of the page.
 * @param id - one of them.
 * @returns what its lines say, with the spaces that keep two words on a line made ordinary.
 */
function linesOf(sections: readonly RowSection[], id: string): [InfoRow['icon'], string, string][] {
  const rows = sections.find(section => section.id === id)?.rows ?? [];
  return rows.map(({ icon, title, detail }) => [icon, title, detail.replaceAll('\u00a0', ' ')]);
}

describe('Given what there is to know of a trip', () => {
  it('Then each place to sleep says when and where, and one more line until when it can be cancelled', () => {
    expect.assertions(1);

    expect(linesOf(sectionsOf({ trips: [TRIP] }), 'stays')).toEqual([
      ['bed', 'Locanda del Porto', 'Tre notti, dal 6 al 9 febbraio. Via del Porto 3. Chiavi al bar'],
      ['calendar', 'Puoi disdire gratis fino al 1° febbraio', 'Tra 35 giorni, te lo ricordo due giorni prima'],
      ['bed', 'Rifugio', 'Due notti, dal 9 all’11 febbraio'],
    ]);
  });

  it.each([
    ['2026-12-27', undefined],
    ['2026-12-28', ['Puoi disdire gratis fino a oggi', 'Il 28 dicembre']],
    ['2026-12-30', ['Puoi disdire gratis fino al 30 dicembre', 'Il 30 dicembre']],
    ['2026-12-31', ['Puoi disdire gratis fino al 31 dicembre', 'Tra 3 giorni, te lo ricordo due giorni prima']],
  ])('Then one that can be cancelled until %s says %j', (cancelBy, line) => {
    expect.assertions(2);
    const stays = [{ name: 'Rifugio', from: '2027-02-06', to: '2027-02-07', cancelBy }];

    const [stay, cancel] = linesOf(sectionsOf({ trips: [{ ...TRIP, stays }] }), 'stays');

    expect(stay?.[2]).toBe('Una notte, dal 6 al 7 febbraio');
    expect(cancel?.slice(1)).toEqual(line);
  });

  it('Then the calendar has what is left of the days of the trip, and one of many days once', () => {
    expect.assertions(2);
    const feast = appointment('Festa');
    const days = [
      { day: '2026-12-27', appointments: [appointment('Partenza', [-12, -10])] },
      { day: MONDAY, appointments: [feast, appointment('Barca', [15, 17], 'Molo 2')] },
      { day: '2026-12-29', appointments: [feast] },
      { day: '2026-12-30', appointments: [appointment('Ritorno', [66, 68])] },
      { day: '2026-12-31', appointments: [appointment('Veglione', [93, 95])] },
    ];

    const sections = sectionsOf({ trips: [TRIP_GOING_ON], days });

    expect(sections.map(({ title }) => title)).toEqual(['Dove dormi', 'In agenda', 'Senza rete']);
    expect(linesOf(sections, 'plans')).toEqual([
      ['calendar', 'Festa', 'Lunedì 28 dicembre'],
      ['calendar', 'Barca', 'Lunedì 28 dicembre alle 15, Molo 2'],
      ['calendar', 'Ritorno', 'Mercoledì 30 dicembre alle 18'],
    ]);
  });

  it('Then of the days before a trip that has not begun there is nothing', () => {
    expect.assertions(1);
    const days = [
      { day: MONDAY, appointments: [appointment('Valigia', [15, 17])] },
      { day: '2026-12-29', appointments: [appointment('Partenza', [30, 32])] },
    ];

    const sections = sectionsOf({ trips: [{ ...TRIP_GOING_ON, firstDay: '2026-12-29' }], days });

    expect(linesOf(sections, 'plans')).toEqual([['calendar', 'Partenza', 'Martedì 29 dicembre alle 6']]);
  });

  it('Then the trips after it say how far they are', () => {
    expect.assertions(1);

    expect(linesOf(sectionsOf({ trips: [TRIP_GOING_ON, { ...TRIP, id: 2, name: 'Mare' }] }), 'later')).toEqual([
      ['plane', 'Mare', 'Tra 40 giorni, dal 6 all’11 febbraio'],
    ]);
  });

  it('Then a part with nothing to say is not there, but the page always says that a phone keeps it', () => {
    expect.assertions(2);

    const sections = sectionsOf({ trips: [{ ...TRIP, stays: [] }] });

    expect(sections.map(({ title }) => title)).toEqual(['Senza rete']);
    expect(linesOf(sections, 'offline')).toEqual([
      ['offline', 'Il viaggio si legge anche in volo', 'Salvato sul telefono alle 10'],
    ]);
  });
});
