import { describe, expect, it } from 'vitest';
import type { Report, Weather } from '@models';
import { dayRowsOf, hourRowsOf, readingAt, soonRowsOf, tomorrowReading } from '../../app/helpers/today-rows.helper';
import { CALL, CHECK_UP, DENTIST, NIGHT_TRAIN, PARTY, TOMORROW } from '../mocks/appointment.mock';
import { ROME } from '../mocks/place.mock';
import { appointment, atHourOf, isoAt, sampleReport, sampleWeather, windyWeather } from '../support/sample-report';

/**
 * @param report - a report.
 * @returns its weather, which is there.
 */
function weatherOf({ weather }: Report): Weather {
  if (!weather) throw new Error('The sample has no weather.');
  return weather;
}

/**
 * @param report - a report.
 * @param hour - the hour it is.
 * @param isTomorrow - whether the list is tomorrow's.
 * @returns what comes next, a line each.
 */
function soonAt(report: Report, hour: number, isTomorrow = false): string[] {
  return soonRowsOf(report, atHourOf(hour), ROME, isTomorrow).map(({ mark, time, text }) =>
    [mark, time ?? '-', text.replaceAll('\u00a0', ' ')].join(' | '),
  );
}

describe('Given what comes next', () => {
  const report = sampleReport({
    weather: sampleWeather(['cloud', 14], ['rain', 4], ['cloud', 12], ['snow', 3], ['cloud', 1]),
    days: [
      {
        day: '2026-12-28',
        appointments: [
          appointment('Festa'),
          appointment('Videochiamata', [11.5, 12.25]),
          appointment('Pranzo', [13, 15]),
        ],
      },
      { day: '2026-12-29', appointments: [appointment('Riunione', [33, 34])] },
    ],
  });

  it.each([
    [10, ['appointment | - | Festa', 'appointment | 11:30 | Videochiamata', 'rain | 14:00 | Pioggia fino alle 18']],
    [14.5, ['appointment | - | Festa', 'appointment | - | Pranzo, fino alle 15', 'rain | - | Pioggia fino alle 18']],
    [19, ['appointment | - | Festa']],
  ])('Then at hour %f it is the first appointments and the first thing that falls, as they start', (hour, rows) => {
    expect.assertions(1);

    expect(soonAt(report, hour)).toEqual(rows);
  });

  it('Then under the line of tomorrow it is tomorrow’s', () => {
    expect.assertions(1);

    expect(soonAt(report, 19, true)).toEqual(['snow | 6:00 | Neve fino alle 9', 'appointment | 9:00 | Riunione']);
  });

  it('Then what goes on past midnight has no hour under tomorrow, where it began the day before', () => {
    expect.assertions(1);
    const dinner = appointment('Cena', [21, 25]);
    const night = sampleReport({
      weather: sampleWeather(['cloud', 22], ['rain', 5], ['cloud', 45]),
      days: [
        { day: '2026-12-28', appointments: [dinner] },
        { day: '2026-12-29', appointments: [dinner, appointment('Riunione', [33, 34])] },
      ],
    });

    expect(soonAt(night, 18, true)).toEqual([
      'appointment | - | Cena, fino all’una',
      'rain | - | Pioggia fino alle 3',
      'appointment | 9:00 | Riunione',
    ]);
  });

  it.each([
    [
      10,
      [
        'departure | 11:15 | Si parte (25 minuti in auto)',
        'appointment | 11:30 | Videochiamata',
        'appointment | 12:00 | Dentista',
      ],
    ],
    [
      11.5,
      [
        'departure | - | È ora di partire (25 minuti in auto)',
        'appointment | - | Videochiamata, fino alle 12:15',
        'appointment | 12:00 | Dentista',
      ],
    ],
    [12, ['appointment | - | Videochiamata, fino alle 12:15', 'appointment | - | Dentista, fino alle 13']],
  ])('Then at hour %f there is the hour to leave, also before an appointment without one', (hour, rows) => {
    expect.assertions(1);

    expect(soonAt(sampleReport({ days: [{ day: '2026-12-28', appointments: [CALL, DENTIST] }] }), hour)).toEqual(rows);
  });

  it('Then the hour to leave comes before its appointment, today and tomorrow', () => {
    expect.assertions(2);
    const both = sampleReport({ days: [{ day: '2026-12-28', appointments: [DENTIST] }, CHECK_UP] });

    expect(soonAt(both, 10)).toEqual([
      'departure | 11:15 | Si parte (25 minuti in auto)',
      'appointment | 12:00 | Dentista',
    ]);
    expect(soonAt(both, 19, true)).toEqual([
      'departure | 8:00 | Si parte (1 ora e 12 in auto)',
      'appointment | 9:00 | Visita',
    ]);
  });

  it.each([
    [
      'for one that goes on past midnight is not there',
      [
        { day: '2026-12-28', appointments: [PARTY] },
        { day: '2026-12-29', appointments: [PARTY, ...TOMORROW.appointments] },
      ],
      ['appointment | - | Festa, fino all’una', 'appointment | 9:00 | Riunione'],
    ],
    [
      'for one after midnight is said to be tonight’s',
      [NIGHT_TRAIN],
      ['departure | - | Si parte stasera alle 23:45 (20 minuti in auto)', 'appointment | 0:30 | Treno'],
    ],
  ])('Then under tomorrow the hour to leave tonight %s', (_case, days, rows) => {
    expect.assertions(1);

    expect(soonAt(sampleReport({ days }), 19, true)).toEqual(rows);
  });

  it('Then the next one to move for is there also after two whole days', () => {
    expect.assertions(1);
    const appointments = [appointment('Festa'), appointment('Ferie'), DENTIST];

    expect(soonAt(sampleReport({ days: [{ day: '2026-12-28', appointments }] }), 10)).toEqual([
      'appointment | - | Festa',
      'departure | 11:15 | Si parte (25 minuti in auto)',
      'appointment | 12:00 | Dentista',
    ]);
  });

  it('Then only the first one to move for has the hour to leave', () => {
    expect.assertions(1);
    const later = { ...appointment('Pranzo', [14, 15]), departure: { at: isoAt(13.5), minutes: 10 } };

    expect(soonAt(sampleReport({ days: [{ day: '2026-12-28', appointments: [DENTIST, later] }] }), 10)).toEqual([
      'departure | 11:15 | Si parte (25 minuti in auto)',
      'appointment | 12:00 | Dentista',
      'appointment | 14:00 | Pranzo',
    ]);
  });

  it.each([
    ['to come', 10, false, ['appointment | 11:30 | Chiamata', 'wind | 14:00 | Vento forte fino a domani alle 2']],
    ['that blows already', 15, false, ['wind | - | Vento forte fino a domani alle 2']],
    ['of the night, under tomorrow', 19, true, ['wind | - | Vento forte fino alle 2']],
    ['that drops at this very hour', 26, false, []],
    ['that has dropped', 27, false, []],
  ])('Then a strong wind %s has its line', (_case, hour, isTomorrow, rows) => {
    expect.assertions(1);
    const windy = sampleReport({
      weather: windyWeather(14, 26),
      days: [{ day: '2026-12-28', appointments: [appointment('Chiamata', [11.5, 12])] }],
    });

    expect(soonAt(windy, hour, isTomorrow)).toEqual(rows);
  });

  it('Then a wind that begins at midnight is of the day after', () => {
    expect.assertions(2);
    const windy = sampleReport({ weather: windyWeather(24, 30), days: [] });

    expect(soonAt(windy, 19)).toEqual([]);
    expect(soonAt(windy, 19, true)).toEqual(['wind | 0:00 | Vento forte fino alle 6']);
  });

  it.each([
    [
      'an hour less, what begins at the midnight after is of tomorrow',
      { day: '2027-03-28', from: '2027-03-27T23:00:00Z' },
      { day: '2027-03-29', from: '2027-03-28T22:00:00Z' },
      '2027-03-28T22:00:00Z',
      [],
    ],
    [
      'an hour more, what begins in its last one is still of today',
      { day: '2027-10-31', from: '2027-10-30T22:00:00Z' },
      { day: '2027-11-01', from: '2027-10-31T23:00:00Z' },
      '2027-10-31T22:00:00Z',
      ['rain | 23:00 | Pioggia fino a domani alle 4', 'wind | 23:00 | Vento forte fino a domani alle 4'],
    ],
  ])('Then on a day that lasts %s', (_case, day, dayAfter, start, rows) => {
    expect.assertions(1);
    const midnight = Date.parse(day.from);
    const begins = Date.parse(start);
    const ends = begins + 5 * 3_600_000;
    const weather = sampleWeather();
    const [sample] = weather.days;
    const changed = sampleReport({
      weather: {
        ...weather,
        hours: weather.hours.map((hour, index) => {
          const from = midnight + index * 3_600_000;
          const falls = from >= begins && from < ends;
          return { ...hour, from: new Date(from).toISOString(), condition: falls ? 'rain' : 'cloud' };
        }),
        days: sample ? [day, dayAfter].map(each => ({ ...sample, ...each })) : [],
        winds: [{ from: start, to: new Date(ends).toISOString() }],
      },
    });

    const soon = soonRowsOf(changed, midnight + 10 * 3_600_000, ROME, false);

    expect(soon.map(({ mark, time, text }) => `${mark} | ${time ?? '-'} | ${text.replaceAll('\u00a0', ' ')}`)).toEqual(
      rows,
    );
  });

  it('Then without a forecast it is the appointments alone', () => {
    expect.assertions(1);

    expect(soonAt({ ...report, weather: undefined }, 16)).toEqual(['appointment | - | Festa']);
  });
});

describe('Given the weather hour by hour', () => {
  it('Then it goes from the hour it is, with the drawing of the night once the sun is down', () => {
    expect.assertions(3);
    const weather = weatherOf(sampleReport({ weather: sampleWeather(['clear', 72]) }));

    const rows = hourRowsOf(weather, atHourOf(10.5), ROME);

    expect(rows.map(({ label }) => label)).toEqual([
      'Ora',
      '11',
      '12',
      '13',
      '14',
      '15',
      '16',
      '17',
      '18',
      '19',
      '20',
      '21',
    ]);
    expect(rows.map(({ icon }) => icon).join(' ')).toBe('sun sun sun sun sun sun sun moon moon moon moon moon');
    expect(rows[0]).toEqual({
      from: atHourOf(10),
      label: 'Ora',
      icon: 'sun',
      word: 'sereno',
      temperature: '6°',
      chance: undefined,
      gusts: undefined,
    });
  });

  it('Then the hours of a strong wind say their gusts, and the others do not', () => {
    expect.assertions(1);
    const weather = weatherOf(sampleReport({ weather: windyWeather(12, 14) }));

    expect(hourRowsOf(weather, atHourOf(10.5), ROME).map(({ gusts }) => gusts)).toEqual([
      ...[undefined, undefined, 72, 72],
      ...Array.from({ length: 8 }, () => undefined),
    ]);
  });

  it('Then an hour says how likely it is that something falls, when it is not next to nothing', () => {
    expect.assertions(1);
    const weather = weatherOf(sampleReport());
    const chances = [undefined, 0, 19, 20, 85];
    const hours = weather.hours.slice(0, chances.length).map((hour, index) => ({ ...hour, chance: chances[index] }));

    expect(hourRowsOf({ ...weather, hours }, atHourOf(0), ROME).map(({ chance }) => chance)).toEqual([
      undefined,
      undefined,
      undefined,
      '20%',
      '85%',
    ]);
  });

  it.each([
    ['always', 'sun'],
    ['never', 'moon'],
  ] as const)('Then where the sun is %s up every hour has the %s', (sun, icon) => {
    expect.assertions(1);
    const weather = weatherOf(sampleReport({ weather: sampleWeather(['clear', 72]) }));
    const days = weather.days.map(day => ({ ...day, sun }));

    expect(new Set(hourRowsOf({ ...weather, days }, atHourOf(4), ROME).map(row => row.icon))).toEqual(new Set([icon]));
  });

  it('Then an hour of a day nobody knows is one by day', () => {
    expect.assertions(1);
    const weather = weatherOf(sampleReport({ weather: sampleWeather(['clear', 72]) }));

    expect(hourRowsOf({ ...weather, days: [] }, atHourOf(4), ROME)[0]?.icon).toBe('sun');
  });
});

describe('Given the weather of the next days', () => {
  it('Then each has its temperatures among those of all of them', () => {
    expect.assertions(3);

    const rows = dayRowsOf(weatherOf(sampleReport()), atHourOf(10));

    expect(rows.map(({ name }) => name)).toEqual(['Domani', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica']);
    // From the lowest, −1°, to the highest, 13°.
    expect(rows[0]).toEqual({
      day: '2026-12-29',
      name: 'Domani',
      icon: 'cloud',
      word: 'nuvole',
      low: '−1°',
      high: '8°',
      range: { from: 0, size: (9 / 14) * 100 },
    });
    expect(rows.at(-1)?.range).toEqual({ from: (5 / 14) * 100, size: (9 / 14) * 100 });
  });

  it('Then a day whose temperatures nobody knows has no bar, and days all alike have one that can be drawn', () => {
    expect.assertions(2);
    const weather = weatherOf(sampleReport());
    const [today, ...others] = weather.days.slice(0, 4);
    const alike = others.map((day, index) => ({
      ...day,
      low: index === 0 ? undefined : 5,
      high: index === 1 ? undefined : 5,
    }));

    const rows = dayRowsOf({ ...weather, days: [...(today ? [today] : []), ...alike] }, atHourOf(10));

    expect(rows.map(({ low, high }) => [low, high])).toEqual([
      ['–', '5°'],
      ['5°', '–'],
      ['5°', '5°'],
    ]);
    expect(rows.map(({ range }) => range)).toEqual([undefined, undefined, { from: 0, size: 0 }]);
  });

  it('Then in a report without the day it is, the first one is not called tomorrow', () => {
    expect.assertions(1);
    const weather = weatherOf(sampleReport());

    expect(dayRowsOf({ ...weather, days: weather.days.slice(2) }, atHourOf(10))[0]?.name).toBe('Mercoledì');
  });
});

describe('Given the words under the line of the day', () => {
  it('Then they are the temperature and the weather of the hour, or what is known of them', () => {
    expect.assertions(4);
    const weather = weatherOf(sampleReport({ weather: sampleWeather(['rain', 72]) }));
    const hours = weather.hours.map(hour => ({ ...hour, temperature: undefined }));

    expect(readingAt(weather, atHourOf(10.5))).toBe('6°, pioggia');
    expect(readingAt({ ...weather, hours }, atHourOf(10.5))).toBe('pioggia');
    expect(readingAt(weather, atHourOf(80))).toBe('');
    expect(readingAt(undefined, atHourOf(10))).toBe('');
  });

  it('Then tomorrow’s are its lowest and highest temperatures, when they are known', () => {
    expect.assertions(4);
    const weather = weatherOf(sampleReport());
    const unknown = (change: object): Weather => ({
      ...weather,
      days: weather.days.map(day => ({ ...day, ...change })),
    });

    expect(tomorrowReading(weather, atHourOf(20))).toBe('Domani, da −1° a 8°');
    expect(tomorrowReading(unknown({ low: undefined }), atHourOf(20))).toBe('Domani');
    expect(tomorrowReading(unknown({ high: undefined }), atHourOf(20))).toBe('Domani');
    expect(tomorrowReading(undefined, atHourOf(20))).toBe('Domani');
  });
});
