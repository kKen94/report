import { describe, expect, it } from 'vitest';
import { CONSTANTS } from '@constants';
import { departureNotice, headlinesOf, morningNotice, welcomeNotice } from '@helpers';
import type { Appointment, Condition, House, Report, WatchedService } from '@models';
import { windsOf } from '../../src/helpers/wind.helper.ts';
import { HOUSE } from '../mocks/house.mock.ts';
import { MOST_BYTES } from '../mocks/notice.mock.ts';
import { COAST, ROME } from '../mocks/place.mock.ts';
import { HUT, INN } from '../mocks/trip.mock.ts';
import {
  appointment,
  sampleDeadline,
  sampleParcel,
  sampleReport,
  sampleTrip,
  wholeDay,
} from '../support/sample-report.ts';
import { at, daysOf, hoursOf, sampleWeather, withGusts } from '../support/sample-weather.ts';

/**
 * @param changes - what the report has.
 * @returns the text of its notice, under the title.
 */
function bodyOf(changes: Partial<Report>): string {
  return morningNotice(sampleReport(changes)).notification.body;
}

describe('Given the report of the morning', () => {
  describe('When it becomes a notice', () => {
    it('Then the title is the one of the moment, and a tap opens the page of today', () => {
      expect.assertions(2);

      const headlines = [
        { from: at(0), lead: 'Stanotte piove.', rest: 'Oggi torna il sole.' },
        { from: at(6), lead: 'Sole fino alle 16:45.', rest: 'Serve la giacca.' },
        { from: at(16), lead: 'Esci adesso,', rest: 'il sole cala alle 16:45.' },
      ];
      const { notification } = morningNotice(sampleReport({ weather: sampleWeather({ headlines }) }));

      expect(notification.title).toBe('Sole fino alle 16:45. Serve la giacca.');
      expect(notification.data.onActionClick.default).toEqual({ operation: 'navigateLastFocusedOrOpen', url: '/oggi' });
    });

    it('Then without the weather, or without a place, it still comes', () => {
      expect.assertions(1);

      expect(morningNotice(sampleReport({ weather: null, place: null })).notification).toMatchObject({
        title: 'Il rapporto di oggi è pronto.',
        body: 'Nessun impegno oggi.',
      });
    });
  });

  describe('When the wind of the day is strong', () => {
    /**
     * @param from - the hour it begins at, from the first midnight.
     * @param to - the hour it drops at.
     * @returns the text of the notice of seven in the morning, under a title about the sun.
     */
    const bodyWith = (from: number, to: number): string =>
      bodyOf({
        weather: sampleWeather({
          hours: withGusts(hoursOf([['clear', 72]]), [[from, to, 78]]),
          winds: [{ from: at(from).getTime(), to: at(to).getTime() }],
        }),
      });

    it.each([
      ['later', 14, 18, 'Vento forte dalle 14 alle 18. Raffiche a 80 all’ora.'],
      ['until midnight', 21, 24, 'Vento forte dalle 21 a mezzanotte. Raffiche a 80 all’ora.'],
      ['into the night', 21, 27, 'Vento forte dalle 21. Raffiche a 80 all’ora.'],
      ['already, until later', 3, 11, 'Vento forte fino alle 11. Raffiche a 80 all’ora.'],
      ['from this very hour', 7, 11, 'Vento forte fino alle 11. Raffiche a 80 all’ora.'],
      ['already, until the night', 3, 30, 'Vento forte fino a stanotte. Raffiche a 80 all’ora.'],
      ['already, until tomorrow', 3, 34, 'Vento forte fino a domani. Raffiche a 80 all’ora.'],
    ])('Then one that blows %s is said before the rest', (_case, from, to, expected) => {
      expect.assertions(1);

      expect(bodyWith(from, to)).toBe(`${expected}\nNessun impegno oggi.`);
    });

    it.each([
      ['has dropped in the night', 1, 5],
      ['drops at this very hour', 1, 7],
      ['is of tomorrow', 24, 30],
    ])('Then one that %s is not said', (_case, from, to) => {
      expect.assertions(1);

      expect(bodyWith(from, to)).toBe('Nessun impegno oggi.');
    });

    it.each<[string, number, [Condition, number][], [number, number, number][], string[]]>([
      [
        'one wind is all in it',
        7,
        [],
        [[14, 18, 78]],
        ['Vento forte dalle 14 alle 18. Raffiche a 80 all’ora.', 'Nessun impegno oggi.'],
      ],
      [
        'the wind begins later, and grows the day after',
        7,
        [],
        [
          [17, 40, 72],
          [40, 50, 104],
        ],
        ['Vento forte dalle 17. Raffiche a 70 all’ora.', 'Nessun impegno oggi.'],
      ],
      [
        'another one as strong is not in it',
        7,
        [],
        [
          [6, 9, 70],
          [15, 19, 72],
        ],
        ['Vento forte fino alle 9. Raffiche a 70 all’ora.', 'Vento forte dalle 15 alle 19.', 'Nessun impegno oggi.'],
      ],
      [
        'a rain and its gusts are in it, and not until when it blows',
        7,
        [
          ['cloud', 10],
          ['rain', 8],
        ],
        [[5, 23, 72]],
        ['Piove dalle 10 alle 18. Raffiche a 70 all’ora.', 'Vento forte fino alle 23.', 'Nessun impegno oggi.'],
      ],
      [
        'the strongest of two winds in a rain is in it, without its hours',
        8,
        [
          ['cloud', 8],
          ['rain', 12],
        ],
        [
          [8, 10, 72],
          [14, 16, 84],
        ],
        [
          'Piove fino alle 20. Raffiche a 80 all’ora.',
          'Vento forte fino alle 10. Raffiche a 70 all’ora.',
          'Vento forte dalle 14 alle 16.',
          'Nessun impegno oggi.',
        ],
      ],
      [
        'a severe wind hides the rain that falls, and the light one of later',
        7,
        [
          ['cloud', 6],
          ['rain', 6],
          ['cloud', 6],
          ['drizzle', 2],
        ],
        [[5, 23, 95]],
        [
          'Vento forte fino alle 23. Raffiche a 100 all’ora.',
          'Piove fino alle 12.',
          'Due gocce alle 18.',
          'Nessun impegno oggi.',
        ],
      ],
      [
        'a severe wind of the afternoon hides the rain of before, and not the one of tomorrow',
        7,
        [
          ['cloud', 10],
          ['rain', 2],
          ['cloud', 14],
          ['rain', 4],
        ],
        [[14, 18, 95]],
        ['Vento forte dalle 14 alle 18. Raffiche a 100 all’ora.', 'Piove dalle 10 alle 12.', 'Nessun impegno oggi.'],
      ],
      [
        'the rain of the evening waits',
        7,
        [
          ['cloud', 21],
          ['rain', 2],
        ],
        [[6, 9, 72]],
        ['Vento forte fino alle 9. Raffiche a 70 all’ora.', 'Piove dalle 21 alle 23.', 'Nessun impegno oggi.'],
      ],
      [
        'the wind of the small hours is in it, without its hours',
        4,
        [],
        [[5, 9, 72]],
        ['Stanotte vento forte. Raffiche a 70 all’ora.', 'Vento forte dalle 5 alle 9.', 'Nessun impegno oggi.'],
      ],
      [
        'it is the evening, and the wind drops at one',
        21.5,
        [
          ['cloud', 22],
          ['storm', 1],
        ],
        [[8, 25, 72]],
        ['Temporale alle 22. Raffiche a 70 all’ora.', 'Vento forte fino all’una.', 'Nessun impegno oggi.'],
      ],
      [
        'the wind is stronger once the rain is over',
        18,
        [
          ['cloud', 8],
          ['rain', 11],
        ],
        [
          [8, 24, 66],
          [24, 27, 80],
        ],
        [
          'Piove fino alle 19. Raffiche a 70 all’ora.',
          'Vento forte fino a stanotte. Raffiche a 80 all’ora.',
          'Nessun impegno oggi.',
        ],
      ],
      [
        'nothing blows, and it says all there is to say of the rain',
        9,
        [
          ['cloud', 8],
          ['rain', 12],
        ],
        [],
        ['Piove fino alle 20. Prendi l’ombrello.', 'Nessun impegno oggi.'],
      ],
    ])('Then under the title, when %s, comes what it leaves out', (_case, when, sky, gusts, expected) => {
      expect.assertions(1);

      const hours = withGusts(hoursOf([...sky, ['cloud', 72]]), gusts);
      const days = daysOf(['cloud', 'cloud', 'cloud']);
      const weather = sampleWeather({ hours, days, winds: windsOf(hours), headlines: headlinesOf(hours, days, ROME) });
      const { title, body } = morningNotice(sampleReport({ weather, writtenAt: at(when) })).notification;

      expect([title, ...body.split('\n')]).toEqual(expected);
    });
  });

  describe('When the wind was stronger in the night', () => {
    it('Then the gusts are the ones still to come', () => {
      expect.assertions(1);

      const hours = withGusts(hoursOf([['clear', 72]]), [
        [3, 5, 95],
        [5, 11, 78],
      ]);
      const winds = [{ from: at(3).getTime(), to: at(11).getTime() }];

      expect(bodyOf({ weather: sampleWeather({ hours, winds }) })).toBe(
        'Vento forte fino alle 11. Raffiche a 80 all’ora.\nNessun impegno oggi.',
      );
    });
  });

  describe('When there are appointments', () => {
    it.each([
      ['one', [appointment('Dentista', 9.5)], 'Alle 9:30 Dentista.'],
      ['two', [appointment('Dentista', 9.5), appointment('Cena', 20)], 'Alle 9:30 Dentista, e un altro impegno.'],
      [
        'three',
        [appointment('Dentista', 9.5), appointment('Riunione', 15), appointment('Cena', 20)],
        'Alle 9:30 Dentista, e altri 2 impegni.',
      ],
      ['a whole day', [wholeDay('Ferie')], 'Oggi: Ferie.'],
      ['a whole day and an hour', [wholeDay('Ferie'), appointment('Cena', 20)], 'Oggi: Ferie.\nAlle 20:00 Cena.'],
      ['one that is over', [appointment('Turno di notte', 1, 6)], 'Nessun impegno oggi.'],
    ])('Then with %s the notice says it as it is', (_case, appointments, expected) => {
      expect.assertions(1);

      expect(bodyOf({ days: [{ day: '2027-01-04', appointments }] })).toBe(expected);
    });

    // The notice is written some seconds after its own minute.
    it.each([
      ['one that begins at that minute', [appointment('Riunione', 7, 8)], 'Alle 7:00 Riunione.'],
      ['one of that minute that has no length', [appointment('Pillola', 7, 7)], 'Alle 7:00 Pillola.'],
      ['one that is going on', [appointment('Turno', 6, 14)], 'Alle 6:00 Turno.'],
      ['one that goes on from yesterday', [appointment('Fiera', -15, 42)], 'Oggi: Fiera.'],
      ['one that ended in the night', [appointment('Concerto', -3, 0.5)], 'Nessun impegno oggi.'],
      [
        'one that is over and one to come',
        [appointment('Palestra', 5, 6), appointment('Dentista', 9.5)],
        'Alle 9:30 Dentista.',
      ],
      [
        'one that is going on and one to come',
        [appointment('Turno', 6, 14), appointment('Dentista', 16)],
        'Alle 16:00 Dentista, e un altro impegno.',
      ],
    ])('Then with %s the notice says it as it is', (_case, appointments, expected) => {
      expect.assertions(1);

      const writtenAt = at(7 + 20 / 3_600);

      expect(bodyOf({ writtenAt, days: [{ day: '2027-01-04', appointments }] })).toBe(expected);
    });

    it.each([
      ['some minutes', 7, 9.5, 9, 25, 'Parti alle 9 (25 minuti in auto).'],
      ['one minute', 7, 9.5, 9.25, 1, 'Parti alle 9:15 (1 minuto in auto).'],
      ['an hour', 7, 14, 12.75, 60, 'Parti alle 12:45 (1 ora in auto).'],
      ['some hours', 1, 4, 1.5, 145, 'Parti all’1:30 (2 ore e 25 minuti in auto).'],
      ['an hour and a minute', 7, 14, 12.5, 61, 'Parti alle 12:30 (1 ora e 1 minuto in auto).'],
      ['more than there are left', 7, 7.5, 7, 25, 'È ora di partire (25 minuti in auto).'],
    ])('Then with %s to get to the first one it says when to leave', (_case, hour, start, leave, minutes, expected) => {
      expect.assertions(1);
      const next = { ...appointment('Dentista', start), departure: { at: at(leave), minutes } } as Appointment;

      expect(bodyOf({ writtenAt: at(hour), days: [{ day: '2027-01-04', appointments: [next] }] }).split('\n')).toEqual([
        expect.stringContaining('Dentista'),
        expected,
      ]);
    });

    it.each([
      [
        'before it',
        8.75,
        'Alle 9:00 Videochiamata, e un altro impegno.\nParti alle 8:45 (25 minuti in auto): Dentista alle 9:30.',
      ],
      ['after it', 9.25, 'Alle 9:00 Videochiamata, e un altro impegno.'],
    ])(
      'Then with one without a way to go it says when to leave for the next, when that comes %s',
      (_case, leave, expected) => {
        expect.assertions(1);
        const dentist = { ...appointment('Dentista', 9.5), departure: { at: at(leave), minutes: 25 } } as Appointment;
        const days = [{ day: '2027-01-04', appointments: [appointment('Videochiamata', 9), dentist] }];

        expect(bodyOf({ days })).toBe(expected);
      },
    );

    it('Then it does not say when to leave for one that has begun', () => {
      expect.assertions(1);
      const turn = { ...appointment('Turno', 6, 14), departure: { at: at(5.5), minutes: 20 } } as Appointment;

      expect(bodyOf({ days: [{ day: '2027-01-04', appointments: [turn] }] })).toBe('Alle 6:00 Turno.');
    });

    it('Then the ones of tomorrow wait for tomorrow', () => {
      expect.assertions(1);

      expect(bodyOf({ days: [{ day: '2027-01-05', appointments: [appointment('Cena', 44)] }] })).toBe(
        'Nessun impegno oggi.',
      );
    });

    it.each([
      ['there is no calendar', []],
      ['none has ever answered', [{ key: 'home', name: null, readAt: null }]],
    ])('Then when %s it does not say that the day is free', (_case, calendars) => {
      expect.assertions(1);

      expect(bodyOf({ calendars })).toBe('');
    });
  });

  describe('When there is something to do', () => {
    it('Then it says what is due today and what is late, and not what is done or can wait', () => {
      expect.assertions(1);

      const deadlines = [
        sampleDeadline({ id: 1, title: 'Bolletta', day: '2027-01-02' }),
        sampleDeadline({ id: 2, title: 'Bollo' }),
        sampleDeadline({ id: 3, title: 'Tagliando' }),
        sampleDeadline({ id: 4, title: 'Fatta', doneAt: at(1) }),
        sampleDeadline({ id: 5, title: 'Domani', day: '2027-01-05' }),
      ];

      expect(bodyOf({ deadlines })).toBe('Nessun impegno oggi.\nScade oggi: Bollo, Tagliando.\nIn ritardo: Bolletta.');
    });

    it.each([
      ['letters of one byte', 'a', 'a…'],
      ['letters of three', '税', '税…'],
      ['pictures of four, the last one cut in half', '🧾', '🧾\uFFFD…'],
    ])('Then a text the makers would refuse is cut, with %s', (_case, letter, end) => {
      expect.assertions(3);

      const deadlines = Array.from({ length: 30 }, (_, id) =>
        sampleDeadline({ id, title: letter.repeat(150), day: '2027-01-02' }),
      );
      const { notification } = morningNotice(sampleReport({ deadlines }));

      expect(notification.body).toHaveLength(CONSTANTS.NOTICES.TEXT_LENGTH + 1);
      expect(notification.body.endsWith(end)).toBe(true);
      expect(Buffer.byteLength(JSON.stringify({ notification }))).toBeLessThanOrEqual(MOST_BYTES);
    });
  });

  describe('When there is a parcel', () => {
    it.each([
      [{ day: '2027-01-04' }, '\nPacco in arrivo oggi: Scarponi.'],
      [{ day: '2027-01-04', from: '10:00', to: '13:30' }, '\nPacco in arrivo oggi: Scarponi, tra le 10 e le 13:30.'],
      [{ day: '2027-01-04', from: '09:00' }, '\nPacco in arrivo oggi: Scarponi, dopo le 9.'],
      [{ day: '2027-01-04', to: '01:00' }, '\nPacco in arrivo oggi: Scarponi, entro l’1.'],
      [{ day: '2027-01-04', to: '01:30' }, '\nPacco in arrivo oggi: Scarponi, entro l’1:30.'],
      [{ day: '2027-01-04', to: '10:00' }, '\nPacco in arrivo oggi: Scarponi, entro le 10.'],
      [{ day: '2027-01-04', arrivedAt: at(1) }, ''],
      [{ day: '2027-01-05' }, ''],
      [{ day: '2027-01-03' }, ''],
      [{}, ''],
    ])('Then the day it arrives it says between what hours: %j', (parcel, line) => {
      expect.assertions(1);

      expect(bodyOf({ parcels: [sampleParcel(parcel)] })).toBe(`Nessun impegno oggi.${line}`);
    });

    it.each([
      [{ keptUntil: '2027-01-07' }, ''],
      [{ keptUntil: '2027-01-06', where: 'Edicola' }, '\nDa ritirare entro dopodomani: Scarponi, Edicola.'],
      [{ keptUntil: '2027-01-05' }, '\nDa ritirare entro domani: Scarponi.'],
      [{ keptUntil: '2027-01-04' }, '\nDa ritirare entro oggi: Scarponi.'],
      [{ keptUntil: '2027-01-04', arrivedAt: at(1) }, ''],
      [{ keptUntil: '2027-01-03' }, ''],
    ])('Then the last days to pick it up are told, and not the ones before nor after: %j', (parcel, line) => {
      expect.assertions(1);

      expect(bodyOf({ parcels: [sampleParcel({ step: 'ready', ...parcel })] })).toBe(`Nessun impegno oggi.${line}`);
    });
  });

  describe('When there is a trip', () => {
    it.each([
      ['today', '2027-01-04', '\nOggi si parte: Giro dell’isola.'],
      ['tomorrow', '2027-01-05', '\nDomani si parte: Giro dell’isola.'],
      ['in two days', '2027-01-06', ''],
      ['since yesterday', '2027-01-03', ''],
    ])('Then it says so the day they leave and the one before: %s', (_case, firstDay, line) => {
      expect.assertions(1);

      const trips = [sampleTrip({ firstDay, stays: [] })];

      expect(bodyOf({ trips })).toBe(`Nessun impegno oggi.${line}`);
    });

    it.each([
      ['2027-01-07', ''],
      ['2027-01-06', '\nLocanda del Porto: puoi disdire gratis fino a dopodomani.'],
      ['2027-01-05', '\nLocanda del Porto: puoi disdire gratis fino a domani.'],
      ['2027-01-04', '\nLocanda del Porto: puoi disdire gratis fino a oggi.'],
      ['2027-01-03', ''],
    ])('Then the last days to cancel a stay are told, and not the ones before nor after: %s', (cancelBy, line) => {
      expect.assertions(1);

      const trips = [sampleTrip({ stays: [HUT] }), sampleTrip({ id: 2, stays: [{ ...INN, cancelBy }] })];

      expect(bodyOf({ trips })).toBe(`Nessun impegno oggi.${line}`);
    });
  });

  describe('When a stay can be cancelled where the clocks are ahead', () => {
    it.each([
      ['the day before', 7, '2027-01-05', 'Locanda del Porto: puoi disdire gratis fino a domani alle 15.'],
      ['that morning', 7, '2027-01-04', 'Locanda del Porto: puoi disdire gratis fino a oggi alle 15.'],
      ['when that day is over there', 15, '2027-01-04', ''],
    ])('Then the last day ends when it does there: %s, at %d', (_case, hour, cancelBy, line) => {
      expect.assertions(1);
      const trips = [sampleTrip({ place: COAST, stays: [{ ...INN, cancelBy }] })];

      expect(bodyOf({ writtenAt: at(hour), calendars: [], trips })).toBe(line);
    });
  });

  describe('When the services at home are watched', () => {
    /** The services, each with its name and how it is, all in one group. */
    const watched = (...services: [string, WatchedService['state']][]): House => ({
      ...HOUSE,
      groups: [{ name: 'Tutto', services: services.map(([name, state]) => ({ name, state, since: null })) }],
    });

    it.each([
      ['all well', watched(['Radio', 'up']), ''],
      ['one being worked on', watched(['Dischi', 'maintenance']), ''],
      ['one that nobody checks any more', watched(['Album', 'up'], ['Dischi', 'unwatched']), ''],
      [
        'nothing checked any more',
        watched(['Album', 'unwatched'], ['Dischi', 'unwatched']),
        '\nUptime Kuma non controlla più i servizi.',
      ],
      ['one down', watched(['Album', 'down'], ['Radio', 'up']), '\nNon risponde: Album.'],
      ['two down', watched(['Album', 'down'], ['Radio', 'down']), '\nNon rispondono: Album, Radio.'],
      ['the same one down in two groups', watched(['Album', 'down'], ['Album', 'down']), '\nNon risponde: Album.'],
      ['nobody who has ever said', { ...HOUSE, readAt: null, groups: [] }, '\nUptime Kuma non risponde.'],
      ['what it said ten minutes ago', { ...HOUSE, readAt: at(7 - 1 / 6) }, '\nNon risponde: Album.'],
      [
        'what it said just before that',
        { ...HOUSE, readAt: new Date(at(7 - 1 / 6).getTime() - 1) },
        '\nUptime Kuma non risponde.',
      ],
    ])('Then with %s it says what does not answer, and no more', (_case, house, line) => {
      expect.assertions(1);

      expect(bodyOf({ house })).toBe(`Nessun impegno oggi.${line}`);
    });
  });
});

describe('Given an appointment to go to', () => {
  it.each([
    ['ten minutes before', at(19.75), 20.5, 24, 'Parti alle 19:55', 'Alle 20:30 Cena, a 24 minuti in auto.'],
    ['at that hour', at(19 + 55 / 60), 20.5, 24, 'È ora di partire', 'Alle 20:30 Cena, a 24 minuti in auto.'],
    ['for one at one', at(19.75), 25, 65, 'Parti alle 19:55', 'All’1 Cena, a 1 ora e 5 minuti in auto.'],
  ])('Then %s its notice says it, and a tap opens the agenda', (_case, now, start, minutes, title, body) => {
    expect.assertions(3);

    const departure = { at: at(19 + 55 / 60), minutes };
    const { notification } = departureNotice({ title: 'Cena', start: at(start), departure }, now, 'Europe/Rome');

    // The one before may still be on the screen: this one is told all the same.
    expect(notification).toMatchObject({ title, body, renotify: true });
    expect(notification.data.onActionClick.default.url).toBe('/agenda');
    // Or it would take the place of the morning one on the phone.
    expect(notification.tag).not.toBe(morningNotice(sampleReport()).notification.tag);
  });
});

describe('Given a browser that has just asked for the notices', () => {
  it.each([
    [
      'the morning one',
      { time: '07:30', departures: false },
      'Avviso attivo',
      'Ogni mattina alle 7:30 arriva qui il rapporto del giorno.',
    ],
    [
      'the one of when to leave',
      { time: null, departures: true },
      'Avviso attivo',
      'Quando devi uscire per un impegno ti arriva qui l’ora di partire, 10 minuti prima.',
    ],
    [
      'both',
      { time: '10:00', departures: true },
      'Avvisi attivi',
      'Ogni mattina alle 10 arriva qui il rapporto del giorno.\nQuando devi uscire per un impegno ti arriva qui l’ora di partire, 10 minuti prima.',
    ],
  ])('Then with %s the first one says when the others will come', (_case, wishes, title, body) => {
    expect.assertions(1);

    expect(welcomeNotice(wishes).notification).toMatchObject({ title, body });
  });
});
