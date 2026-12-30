import { describe, expect, it } from 'vitest';
import { reportOf } from '@helpers';
import type { ReportAnswer } from '@models';
import { storiesOf, zoneOf } from '../../app/helpers/report.helper';
import { twilightOn } from '../../app/helpers/sun.helper';
import { DENTIST } from '../mocks/appointment.mock';
import { MONDAY } from '../mocks/day.mock';
import { HOUSE } from '../mocks/house.mock';
import { MEASURES } from '../mocks/measures.mock';
import { BRIDGE, NEWS } from '../mocks/news.mock';
import { BOOTS } from '../mocks/parcel.mock';
import { TOWN } from '../mocks/place.mock';
import { TRIP } from '../mocks/trip.mock';
import { appointment, atHourOf, isoAt, sampleAnswer, sampleWeather, windyWeather } from '../support/sample-report';
import { withHours } from '../support/sample-weather';

describe('Given a report as the api writes it', () => {
  it('Then the pages read it with its moments as numbers', () => {
    expect.assertions(5);

    const report = reportOf(
      sampleAnswer({
        calendars: [{ name: 'Casa', readAt: isoAt(9) }, {}],
        days: [{ day: '2026-12-28', appointments: [appointment('Festa'), appointment('Cena', [20, 22], 'Da Anna')] }],
      }),
    );

    expect(report.writtenAt).toBe(atHourOf(10));
    expect(report.weather?.hours[1]).toEqual({
      from: atHourOf(1),
      condition: 'cloud',
      temperature: 6,
      chance: 0,
      gusts: 10,
    });
    expect(report.weather?.days[0]?.sun).toEqual({
      rise: atHourOf(7 + 50 / 60),
      set: atHourOf(16 + 40 / 60),
      twilight: twilightOn(MONDAY, TOWN),
    });
    expect(report.calendars).toEqual([
      { name: 'Casa', readAt: atHourOf(9) },
      { name: undefined, readAt: undefined },
    ]);
    expect(report.days[0]?.appointments).toEqual([
      { id: 'Festa', title: 'Festa', where: undefined, time: undefined },
      { id: 'Cena', title: 'Cena', where: 'Da Anna', time: { start: atHourOf(20), end: atHourOf(22) } },
    ]);
  });

  it('Then of the hour to leave for an appointment there is the moment too', () => {
    expect.assertions(2);
    const days = (at: string): ReportAnswer['days'] => [
      { day: '2026-12-28', appointments: [{ ...DENTIST, departure: { at, minutes: 25 } }] },
    ];

    const report = reportOf(sampleAnswer({ days: days(isoAt(11.25)) }));

    expect(report.days[0]?.appointments[0]?.departure).toEqual({ at: atHourOf(11.25), minutes: 25 });
    expect(() => reportOf(sampleAnswer({ days: days('presto') }))).toThrow('Not a moment in ISO 8601');
  });

  it('Then a day without a sunrise says which kind it is', () => {
    expect.assertions(1);
    const weather = sampleWeather();
    const [first] = weather.days;
    if (first) weather.days = [{ day: first.day, from: first.from, condition: 'clear', daylight: 'never' }];

    expect(reportOf(sampleAnswer({ weather })).weather?.days).toEqual([
      { day: '2026-12-28', from: atHourOf(0), condition: 'clear', low: undefined, high: undefined, sun: 'never' },
    ]);
  });

  it.each([
    ['of the report', sampleAnswer({ writtenAt: 'yesterday' })],
    [
      'of an appointment, left out',
      sampleAnswer({
        days: [{ day: '2026-12-28', appointments: [{ id: 'a', title: 'A', allDay: false, start: isoAt(9) }] }],
      }),
    ],
  ])('Then a moment nobody can read %s is an error, never an hour', (_case, answer) => {
    expect.assertions(1);

    expect(() => reportOf(answer)).toThrow('Not a moment in ISO 8601');
  });

  it('Then an hour of weather has all of its measures, and the ones nobody wrote stay unknown', () => {
    expect.assertions(2);
    const weather = withHours(sampleWeather(), hour => (hour === 0 ? MEASURES : {}));

    const { weather: read } = reportOf(sampleAnswer({ weather }));

    expect(read?.hours[0]).toEqual({ from: atHourOf(0), condition: 'cloud', temperature: 6, ...MEASURES });
    expect(read?.hours[1]?.feels).toBeUndefined();
  });

  it('Then its winds have their moments as numbers too, and one kept by an older release has none', () => {
    expect.assertions(2);
    const { winds: _, ...older } = sampleWeather();

    expect(reportOf(sampleAnswer({ weather: windyWeather(14, 18) })).weather?.winds).toEqual([
      { from: atHourOf(14), to: atHourOf(18) },
    ]);
    expect(reportOf(sampleAnswer({ weather: older })).weather?.winds).toEqual([]);
  });

  it('Then its trips have their weather with its moments as numbers too', () => {
    expect.assertions(2);

    const { trips } = reportOf(sampleAnswer({ trips: [{ ...TRIP, weather: sampleWeather() }, TRIP] }));

    expect(trips.map(({ weather }) => weather?.readAt)).toEqual([atHourOf(9.75), undefined]);
    expect(trips[1]).toEqual({ ...TRIP, weather: undefined });
  });

  it('Then the services at home have their moments as numbers too, and what nobody knows stays unknown', () => {
    expect.assertions(3);

    const { house } = reportOf(sampleAnswer({ house: HOUSE }));

    expect(house).toMatchObject({ address: HOUSE.address, readAt: atHourOf(9 + 58 / 60) });
    expect(house?.groups.map(({ services }) => services.map(({ since }) => since))).toEqual([
      [undefined, undefined],
      [undefined],
      [atHourOf(9.3)],
    ]);
    expect(reportOf(sampleAnswer({ house: { address: HOUSE.address, groups: [] } })).house?.readAt).toBeUndefined();
  });

  it.each([
    [true, true],
    [false, false],
    // One that a phone kept, of a release that did not say it.
    [undefined, false],
  ])('Then with %s it has an assistant: %s', (assistant, expected) => {
    expect.assertions(1);

    expect(reportOf({ ...sampleAnswer(), assistant }).hasAssistant).toBe(expected);
  });

  it('Then the news say when they were gathered as a number too, and nothing until they are', () => {
    expect.assertions(4);

    const { news } = reportOf(sampleAnswer({ news: NEWS }));

    expect(news).toMatchObject({ day: MONDAY, gatheredAt: atHourOf(6 + 1 / 60), earlier: NEWS.earlier });
    expect(news?.stories.map(({ id, publishedAt }) => [id, publishedAt])).toEqual([
      ['film', atHourOf(-6)],
      ['libro', atHourOf(-14.5)],
      ['mostra', atHourOf(-24 * 4 + 10)],
    ]);
    expect(reportOf(sampleAnswer({ news: { stories: [] } })).news).toEqual({
      day: undefined,
      gatheredAt: undefined,
      stories: [],
      earlier: [],
    });
    expect(reportOf(sampleAnswer()).news).toBeUndefined();
  });

  it('Then a story kept from a release that did not say when it came out does not say it', () => {
    expect.assertions(2);
    const { publishedAt: _publishedAt, ...older } = BRIDGE;

    expect(storiesOf([older])).toEqual([{ ...older, publishedAt: undefined }]);
    expect(() => storiesOf([{ ...BRIDGE, publishedAt: 'ieri' }])).toThrow('Not a moment in ISO 8601');
  });

  it('Then its saved stories are the ones the api gave, and one kept from a release without them has none', () => {
    expect.assertions(2);

    expect(reportOf(sampleAnswer({ savedStories: ['film'] })).savedStories).toEqual(['film']);
    expect(reportOf(sampleAnswer()).savedStories).toEqual([]);
  });

  it('Then its parcels are the ones the api gave, and one kept from a release without them has none', () => {
    expect.assertions(2);
    const { parcels: _parcels, ...older } = sampleAnswer({ parcels: [BOOTS] });

    expect(reportOf(sampleAnswer({ parcels: [BOOTS] })).parcels).toEqual([BOOTS]);
    expect(reportOf(older).parcels).toEqual([]);
  });

  it('Then one the phone kept from a release without trips has none', () => {
    expect.assertions(1);
    const { trips: _trips, ...older } = sampleAnswer({ trips: [TRIP] });

    expect(reportOf(older).trips).toEqual([]);
  });

  it('Then its hours are the place’s, and the ones of Rome until there is a place', () => {
    expect.assertions(2);
    const { place } = sampleAnswer();

    expect(zoneOf(reportOf(sampleAnswer({ ...(place && { place: { ...place, timeZone: 'Asia/Tokyo' } }) })))).toBe(
      'Asia/Tokyo',
    );
    expect(zoneOf(reportOf(sampleAnswer({ place: undefined })))).toBe('Europe/Rome');
  });
});
