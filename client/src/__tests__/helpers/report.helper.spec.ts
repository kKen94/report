import { describe, expect, it } from 'vitest';
import { reportOf } from '@helpers';
import { zoneOf } from '../../app/helpers/report.helper';
import { appointment, atHourOf, isoAt, sampleAnswer, sampleWeather } from '../support/sample-report';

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
    expect(report.weather?.hours[1]).toEqual({ from: atHourOf(1), condition: 'cloud', temperature: 6, chance: 0 });
    expect(report.weather?.days[0]?.sun).toEqual({ rise: atHourOf(7 + 50 / 60), set: atHourOf(16 + 40 / 60) });
    expect(report.calendars).toEqual([
      { name: 'Casa', readAt: atHourOf(9) },
      { name: undefined, readAt: undefined },
    ]);
    expect(report.days[0]?.appointments).toEqual([
      { id: 'Festa', title: 'Festa', where: undefined, time: undefined },
      { id: 'Cena', title: 'Cena', where: 'Da Anna', time: { start: atHourOf(20), end: atHourOf(22) } },
    ]);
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

  it('Then its hours are the place’s, and the ones of Rome until there is a place', () => {
    expect.assertions(2);
    const { place } = sampleAnswer();

    expect(zoneOf(reportOf(sampleAnswer({ ...(place && { place: { ...place, timeZone: 'Asia/Tokyo' } }) })))).toBe(
      'Asia/Tokyo',
    );
    expect(zoneOf(reportOf(sampleAnswer({ place: undefined })))).toBe('Europe/Rome');
  });
});
