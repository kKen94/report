import { describe, expect, it } from 'vitest';
import type { Place, Trip, TripAnswer } from '@models';
import { tripLineOf, tripWordsOf } from '../../app/helpers/trip-words.helper';
import { MONDAY } from '../mocks/day.mock';
import { NORTH, ROME, SOUTH } from '../mocks/place.mock';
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
    ['2026-12-27', 'Giro dell’isola, si parte oggi. Là sono le 8:00'],
    ['2026-12-29', 'Giro dell’isola, giorno 3 di 4. Stanotte: Locanda'],
    ['2026-12-30', 'Giro dell’isola, ultimo giorno'],
  ])('Then on %s it says «%s»', (today, line) => {
    expect.assertions(1);

    expect(plain(tripLineOf(tripOf(TRIP_GOING_ON), atHourOf(10), today, ROME))).toBe(line);
  });

  it.each([
    ['2026-12-28', 'Locanda del Porto: puoi disdire gratis fino a oggi'],
    ['2026-12-29', 'Locanda del Porto: puoi disdire gratis fino a domani'],
    ['2026-12-30', 'Locanda del Porto: puoi disdire gratis fino al 30 dicembre'],
    ['2026-12-31', 'Giro dell’isola tra 40 giorni. Là sono le 8:00'],
    ['2026-12-27', 'Giro dell’isola tra 40 giorni. Là sono le 8:00'],
  ])('Then a stay that can be cancelled until %s makes it say «%s»', (cancelBy, line) => {
    expect.assertions(1);
    const [first, ...others] = TRIP.stays;
    const stays = [...others, ...(first ? [{ ...first, cancelBy }] : [])];

    expect(plain(tripLineOf(tripOf({ ...TRIP, stays }), atHourOf(10), MONDAY, ROME))).toBe(line);
  });

  it('Then a long name is cut at a word', () => {
    expect.assertions(1);
    const name = 'Il giro delle isole con tutta la banda dei cugini';

    expect(tripLineOf(tripOf({ ...TRIP_GOING_ON, name, stays: [] }), atHourOf(10), MONDAY, ROME)).toBe(
      'Il giro delle isole con tutta la…, giorno 2 di 4',
    );
  });
});
