import { describe, expect, it } from 'vitest';
import type { Report } from '@models';
import { soonRowsOf } from '../../app/helpers/today-rows.helper';
import { CALL, CHECK_UP, DENTIST, NIGHT_TRAIN, PARTY, TOMORROW } from '../mocks/appointment.mock';
import { ROME } from '../mocks/place.mock';
import { appointment, atHourOf, isoAt, sampleReport, sampleWeather, windyWeather } from '../support/sample-report';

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

  it('Then each leads to the page that has the rest of it', () => {
    expect.assertions(1);
    const windy = sampleReport({
      weather: { ...windyWeather(12, 18), hours: sampleWeather(['cloud', 13], ['rain', 4], ['cloud', 1]).hours },
      days: [{ day: '2026-12-28', appointments: [DENTIST] }],
    });

    expect(soonRowsOf(windy, atHourOf(10), ROME, false).map(({ mark, page }) => [mark, page.path])).toEqual([
      ['departure', '/agenda'],
      ['appointment', '/agenda'],
      ['wind', '/meteo'],
      ['rain', '/meteo'],
    ]);
  });

  it('Then without a forecast it is the appointments alone', () => {
    expect.assertions(1);

    expect(soonAt({ ...report, weather: undefined }, 16)).toEqual(['appointment | - | Festa']);
  });
});
