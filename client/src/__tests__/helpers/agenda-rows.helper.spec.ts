import { describe, expect, it } from 'vitest';
import { dayTitleOf, eventRowsOf, weekOf } from '../../app/helpers/agenda-rows.helper';
import { CHECK_UP, CONFERENCE, DENTIST, NIGHT_TRAIN } from '../mocks/appointment.mock';
import { MONDAY } from '../mocks/day.mock';
import { appointment, atHourOf, sampleReport } from '../support/sample-report';

describe('Given the week, a day at a time', () => {
  it('Then it goes from today, with a dot for each appointment up to four', () => {
    expect.assertions(3);
    const many = Array.from({ length: 6 }, (_, index) => appointment(`Impegno ${index}`, [24 + index, 25 + index]));
    const report = sampleReport({
      days: [
        { day: MONDAY, appointments: [appointment('Cena', [20, 22])] },
        { day: '2026-12-29', appointments: many },
      ],
    });

    const week = weekOf(report, MONDAY);

    expect(week.map(({ short, number }) => `${short} ${number}`)).toEqual([
      'lun 28',
      'mar 29',
      'mer 30',
      'gio 31',
      'ven 1',
      'sab 2',
      'dom 3',
    ]);
    expect(week.map(({ dots }) => dots.length)).toEqual([1, 4, 0, 0, 0, 0, 0]);
    expect(week.slice(0, 3).map(({ label }) => label)).toEqual([
      'lunedì 28 dicembre, un impegno',
      'martedì 29 dicembre, 6 impegni',
      'mercoledì 30 dicembre, nessun impegno',
    ]);
  });

  it.each([
    [MONDAY, 'Oggi'],
    ['2026-12-29', 'Domani'],
    ['2026-12-31', 'Giovedì 31 dicembre'],
  ])('Then %s is called %s', (day, title) => {
    expect.assertions(1);

    expect(dayTitleOf(day, MONDAY)).toBe(title);
  });
});

describe('Given the appointments of a day', () => {
  it.each([
    ['one to come', appointment('Cena', [20, 22], 'Da Anna'), '20:00', 'Fino alle 22, Da Anna', false],
    ['one that is over', appointment('Corsa', [7, 8], 'Parco'), '7:00', 'Finito, Parco', true],
    ['one going on', appointment('Mostra', [9, 11]), '9:00', 'Fino alle 11', false],
    ['one of the whole day', appointment('Festa', undefined, 'Casa'), undefined, 'Tutto il giorno, Casa', false],
    ['one that began the day before', appointment('Viaggio', [-3, 12]), undefined, 'Fino alle 12', false],
    ['one that ends the day after', appointment('Turno', [22, 30]), '22:00', 'Fino a domani alle 6', false],
    ['one that is a moment', appointment('Treno', [15, 15]), '15:00', '', false],
  ])('Then %s says when and where', (_case, event, time, detail, isOver) => {
    expect.assertions(1);
    const report = sampleReport({ days: [{ day: MONDAY, appointments: [event] }] });

    const rows = eventRowsOf(report, MONDAY, atHourOf(10), 'Europe/Rome');

    expect(rows.map(row => ({ ...row, detail: row.detail.replaceAll('\u00a0', ' ') }))).toEqual([
      { id: event.id, title: event.title, time, detail, departure: undefined, isOver },
    ]);
  });

  it.each([
    ['before leaving', 10, MONDAY, DENTIST, 'Parti alle 11:15 (25 minuti in auto)'],
    ['when it is time to go', 11.25, MONDAY, DENTIST, 'È ora di partire (25 minuti in auto)'],
    ['once it has begun', 12, MONDAY, DENTIST, undefined],
    ['the day before', 10, CHECK_UP.day, CHECK_UP.appointments[0], 'Parti alle 8 (1 ora e 12 in auto)'],
    [
      'the evening before',
      20,
      NIGHT_TRAIN.day,
      NIGHT_TRAIN.appointments[0],
      'Parti la sera prima alle 23:45 (20 minuti in auto)',
    ],
    ['under the first of its days', 19, '2026-12-29', CONFERENCE, 'Parti alle 8:15 (25 minuti in auto)'],
    ['under another of its days', 19, '2026-12-30', CONFERENCE, undefined],
  ])('Then %s it says when to leave, as long as it is of use', (_case, hour, day, event, departure) => {
    expect.assertions(1);
    const report = sampleReport({ days: [{ day, appointments: event ? [event] : [] }] });

    const [row] = eventRowsOf(report, day, atHourOf(hour), 'Europe/Rome');

    expect(row?.departure?.replaceAll('\u00a0', ' ')).toBe(departure);
  });

  it('Then under another day «domani» is not the day after that one', () => {
    expect.assertions(1);
    const report = sampleReport({ days: [{ day: '2026-12-31', appointments: [appointment('Capodanno', [92, 99])] }] });

    expect(eventRowsOf(report, '2026-12-31', atHourOf(10), 'Europe/Rome')[0]?.detail.replaceAll('\u00a0', ' ')).toBe(
      'Fino a venerdì alle 3',
    );
  });
});
