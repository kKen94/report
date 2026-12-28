import { describe, expect, it } from 'vitest';
import type { Place, Trip, TripAnswer } from '@models';
import { closingStayOf, freeUntil, tripLineOf, tripWordsOf } from '../../app/helpers/trip-words.helper';
import { MONDAY } from '../mocks/day.mock';
import { COAST, ISLAND, NORTH, ROME, SOUTH } from '../mocks/place.mock';
import { LATE_SUNSET } from '../mocks/sun.mock';
import { TRIP, TRIP_GOING_ON } from '../mocks/trip.mock';
import { atHourOf, isoAt, sampleReport, sampleWeather } from '../support/sample-report';

/**
 * @param answer - a trip, as the api writes it.
 * @returns the trip, as the pages read it.
 */
function tripOf(answer: TripAnswer): Trip {
  const [trip] = sampleReport({ trips: [answer] }).trips;
  if (!trip) throw new Error('The report has lost its trip.');
  return trip;
}

/**
 * @param text - a text with the spaces that keep two words on a line.
 * @returns it with ordinary ones, to be read here.
 */
function plain(text: string): string {
  return text.replaceAll('\u00a0', ' ');
}

describe('Given the title of the trips', () => {
  it.each([
    ['2027-02-06', '2027-02-11', 'Giro dell’isola tra 40 giorni.'],
    ['2026-12-30', '2027-01-02', 'Giro dell’isola tra 2 giorni.'],
    ['2026-12-29', '2027-01-02', 'Giro dell’isola, si parte domani.'],
    ['2026-12-28', '2027-01-02', 'Giro dell’isola, si parte oggi.'],
    ['2026-12-27', '2026-12-30', 'Giro dell’isola, giorno 2 di 4.'],
    ['2026-12-25', '2026-12-28', 'Giro dell’isola, ultimo giorno.'],
    ['2026-12-28', '2026-12-28', 'Giro dell’isola, si parte oggi.'],
  ])('Then of one from %s to %s it says «%3$s»', (firstDay, lastDay, lead) => {
    expect.assertions(1);

    expect(tripWordsOf(tripOf({ ...TRIP, firstDay, lastDay }), atHourOf(10), MONDAY).lead).toBe(lead);
  });

  it.each<[string, Partial<TripAnswer>, string]>([
    ['a winter day', {}, 'Quando arrivi il sole sta su dieci ore e mezza.'],
    ['a night of months', { place: NORTH }, 'Quando arrivi il sole non sorge.'],
    ['a day of months', { place: SOUTH }, 'Quando arrivi il sole non cala.'],
  ])('Then before leaving it says the light there is on the first day: %s', (_case, change, rest) => {
    expect.assertions(1);
    const firstDay = change.place ? '2027-01-06' : TRIP.firstDay;

    expect(tripWordsOf(tripOf({ ...TRIP, ...change, firstDay }), atHourOf(10), MONDAY).rest).toBe(rest);
  });

  it('Then on the day one leaves it says the light of the arrival, not of where one still is', () => {
    expect.assertions(1);
    const trip = tripOf({ ...TRIP_GOING_ON, firstDay: MONDAY });

    expect(tripWordsOf(trip, atHourOf(10), MONDAY).rest).toBe('Quando arrivi il sole sta su nove ore e mezza.');
  });

  it.each<[string, number, Place | undefined, string]>([
    ['before the sunrise', 9, undefined, 'Il sole sorge alle 8:05.'],
    ['by day', 14, undefined, 'Il sole cala alle 17:34.'],
    ['in the evening', 22, undefined, 'Domani sorge alle 8:06.'],
    ['where it does not rise', 12, NORTH, 'Oggi il sole non sorge.'],
    ['where it does not set', 12, SOUTH, 'Oggi il sole non cala.'],
  ])('Then once there it says what the sun does next: %s', (_case, hour, place, rest) => {
    expect.assertions(1);
    const trip = tripOf({ ...TRIP_GOING_ON, ...(place && { place }) });

    expect(plain(tripWordsOf(trip, atHourOf(hour), MONDAY).rest)).toBe(rest);
  });

  it.each([
    ['is still up, until it sets', '2027-06-09T00:10+02:00', 'Il sole cala alle 0:25.'],
    ['has set, and the next one is of the same day', '2027-06-09T00:50+02:00', 'Il sole sorge all’1:41.'],
  ])('Then far north, in summer, after midnight the sun of the day before %s', (_case, moment, rest) => {
    expect.assertions(1);
    const trip = tripOf({ ...TRIP, place: LATE_SUNSET, firstDay: '2027-06-01', lastDay: '2027-06-10', stays: [] });

    expect(plain(tripWordsOf(trip, Date.parse(moment), '2027-06-09').rest)).toBe(rest);
  });

  it('Then in the evening the sunrise is the one of the day after, as the forecast has it', () => {
    expect.assertions(1);
    const weather = sampleWeather();
    weather.days = weather.days.map((day, index) => (index === 1 ? { ...day, sunrise: isoAt(33.5) } : day));

    expect(plain(tripWordsOf(tripOf({ ...TRIP_GOING_ON, weather }), atHourOf(23), MONDAY).rest)).toBe(
      'Domani sorge alle 7:30.',
    );
  });

  it('Then on the last evening before a night of months there is no sunrise to say', () => {
    expect.assertions(1);
    const weather = sampleWeather();
    weather.days = weather.days.map((day, index) =>
      index === 0 ? day : { day: day.day, from: day.from, condition: day.condition, daylight: 'never' },
    );

    expect(tripWordsOf(tripOf({ ...TRIP_GOING_ON, weather }), atHourOf(23), MONDAY).rest).toBe(
      'Per oggi il sole è calato.',
    );
  });
});

describe('Given the tile of the trips', () => {
  it.each<[string, TripAnswer, string]>([
    ['the hour there', TRIP, 'Giro dell’isola tra 40 giorni. Là sono le 8:00'],
    ['no hour, when it is the same', { ...TRIP, place: NORTH }, 'Giro dell’isola tra 40 giorni'],
    ['where one sleeps tonight', TRIP_GOING_ON, 'Giro dell’isola, giorno 2 di 4. Stanotte: Rifugio'],
    ['only the day, with no place to sleep', { ...TRIP_GOING_ON, stays: [] }, 'Giro dell’isola, giorno 2 di 4'],
  ])('Then it has %s', (_case, answer, line) => {
    expect.assertions(1);

    expect(plain(tripLineOf(tripOf(answer), atHourOf(10), MONDAY, ROME))).toBe(line);
  });

  it.each([
    ['2026-12-26', 10, 'Giro dell’isola, si parte domani. Là sono le 8:00'],
    ['2026-12-27', 10, 'Giro dell’isola, si parte oggi. Stanotte: Rifugio'],
    ['2026-12-29', 10, 'Giro dell’isola, giorno 3 di 4. Stanotte: Locanda'],
    ['2026-12-30', 10, 'Giro dell’isola, ultimo giorno'],
    // Until the small hours are over the night is the one begun the day before.
    ['2026-12-28', 0, 'Giro dell’isola, giorno 2 di 4. Stanotte: Rifugio'],
    ['2026-12-29', 4.9, 'Giro dell’isola, giorno 3 di 4. Stanotte: Rifugio'],
    ['2026-12-29', 5, 'Giro dell’isola, giorno 3 di 4. Stanotte: Locanda'],
    ['2026-12-30', 0.5, 'Giro dell’isola, ultimo giorno. Stanotte: Locanda'],
  ])('Then on %s at %d it says «%s»', (today, hour, line) => {
    expect.assertions(1);

    expect(plain(tripLineOf(tripOf(TRIP_GOING_ON), atHourOf(hour), today, ROME))).toBe(line);
  });

  it('Then on the day one leaves, with no place to sleep yet, it has the hour there', () => {
    expect.assertions(1);
    const trip = tripOf({ ...TRIP_GOING_ON, firstDay: MONDAY, stays: [] });

    expect(plain(tripLineOf(trip, atHourOf(10), MONDAY, ROME))).toBe('Giro dell’isola, si parte oggi. Là sono le 8:00');
  });

  it.each([
    ['2026-12-27', undefined],
    ['2026-12-28', 'Locanda del Porto: puoi disdire gratis fino a oggi'],
    ['2026-12-29', 'Locanda del Porto: puoi disdire gratis fino a domani'],
    ['2026-12-30', 'Locanda del Porto: puoi disdire gratis fino al 30 dicembre'],
    ['2026-12-31', undefined],
  ])('Then a stay that can be cancelled until %s makes it say «%s»', (cancelBy, line) => {
    expect.assertions(1);
    const [first, ...others] = TRIP.stays;
    const stays = [...others, ...(first ? [{ ...first, cancelBy }] : [])];

    const said = closingStayOf([tripOf({ ...TRIP, stays })], atHourOf(10), ROME);

    expect(said && plain(said)).toBe(line);
  });

  it('Then of more than one, of any trip, it says the one that ends first', () => {
    expect.assertions(1);
    const stay = (name: string, cancelBy: string): TripAnswer['stays'][number] => ({
      name,
      from: TRIP.firstDay,
      to: TRIP.lastDay,
      cancelBy,
    });
    const trips = [
      tripOf({ ...TRIP, stays: [stay('Locanda', '2026-12-30'), stay('Rifugio', '2026-12-29')] }),
      // The same day, and it ends nine hours before: there the clocks are ahead.
      tripOf({ ...TRIP, id: 2, place: COAST, stays: [stay('Capanno', '2026-12-29')] }),
    ];

    expect(plain(closingStayOf(trips, atHourOf(10), ROME) ?? '')).toBe(
      'Capanno: puoi disdire gratis fino a domani alle 15',
    );
  });

  it('Then a long name is cut at a word', () => {
    expect.assertions(1);
    const name = 'Il giro delle isole con tutta la banda dei cugini';

    expect(tripLineOf(tripOf({ ...TRIP_GOING_ON, name, stays: [] }), atHourOf(10), MONDAY, ROME)).toBe(
      'Il giro delle isole con tutta la…, giorno 2 di 4',
    );
  });
});

describe('Given the last day to cancel without paying', () => {
  it.each<[string, Place, string, number, string | undefined]>([
    ['on the same clocks', NORTH, '2026-12-28', 23.9, 'a oggi'],
    ['where the clocks are behind, by our day', ISLAND, '2026-12-28', 23.9, 'a oggi'],
    ['where they are behind, once our day is over', ISLAND, '2026-12-28', 24.5, undefined],
    ['where the clocks are ahead, that morning', COAST, '2026-12-28', 10, 'a oggi alle 15'],
    ['where they are ahead, a minute before the end', COAST, '2026-12-28', 15 - 1 / 60, 'a oggi alle 15'],
    ['where they are ahead, once it is over there', COAST, '2026-12-28', 15, undefined],
    ['where they are ahead, days before', COAST, '2027-01-08', 10, 'all’8 gennaio alle 15'],
    // On the last Sunday of March the clocks of Rome go ahead by an hour: the ones of the coast never do.
    ['across a change of the clocks', COAST, '2027-03-28', 10, 'al 28 marzo alle 16'],
  ])('Then %s it ends when it does there', (_case, place, cancelBy, hour, words) => {
    expect.assertions(1);

    const until = freeUntil(cancelBy, place, atHourOf(hour), ROME);

    expect(until && plain(until.words)).toBe(words);
  });

  it('Then with no such day there is nothing to say', () => {
    expect.assertions(1);

    expect(freeUntil(undefined, ISLAND, atHourOf(10), ROME)).toBeUndefined();
  });
});
