import ICAL from 'ical.js';
import { describe, expect, it, vi } from 'vitest';
import { CONSTANTS } from '@constants';
import { calendarContentOf, logger } from '@helpers';
import type { AgendaWindow, Appointment } from '@models';
import { DINNER, OWNER, YOGA } from '../mocks/calendar-file.mock.ts';
import { THREE_WEEKS } from '../mocks/day.mock.ts';
import { calendarFile } from '../support/sample-calendar.ts';

/**
 * @param events - the lines of each appointment.
 * @param header - other lines of the calendar.
 * @param window - the days to read.
 * @returns the appointments, each as a line: its title, then when it is.
 */
function read(events: string[][], header: string[] = [], window: AgendaWindow = THREE_WEEKS): string[] {
  const when = (appointment: Appointment): string =>
    appointment.allDay
      ? `${appointment.firstDay}/${appointment.lastDay}`
      : `${appointment.start.toISOString()}/${appointment.end.toISOString()}`;
  return calendarContentOf(calendarFile(events, header), window).appointments.map(
    appointment => `${appointment.title} ${when(appointment)}`,
  );
}

describe('Given the file of a calendar', () => {
  describe('When it has an appointment with an hour', () => {
    it('Then it is read with its title, its place and its times', () => {
      expect.assertions(1);

      const file = calendarFile(
        [
          [
            'UID:dentist@example',
            'SUMMARY:Dentista\\, controllo',
            'LOCATION: Via Roma 1 ',
            'DTSTART;TZID=Europe/Rome:20270105T170000',
            'DTEND;TZID=Europe/Rome:20270105T180000',
          ],
        ],
        ['X-WR-CALNAME:Casa'],
      );

      expect(calendarContentOf(file, THREE_WEEKS)).toEqual({
        name: 'Casa',
        appointments: [
          {
            id: 'dentist@example',
            title: 'Dentista, controllo',
            where: 'Via Roma 1',
            allDay: false,
            start: new Date('2027-01-05T16:00:00Z'),
            end: new Date('2027-01-05T17:00:00Z'),
          },
        ],
      });
    });

    it('Then without a title it is still there, and a calendar without a name has none', () => {
      expect.assertions(1);

      const file = calendarFile([['UID:a@example', 'SUMMARY: ', 'DTSTART:20270105T090000Z', 'DURATION:PT30M']]);

      expect(calendarContentOf(file, THREE_WEEKS)).toEqual({
        name: null,
        appointments: [
          {
            id: 'a@example',
            title: 'Impegno senza titolo',
            where: null,
            allDay: false,
            start: new Date('2027-01-05T09:00:00Z'),
            end: new Date('2027-01-05T09:30:00Z'),
          },
        ],
      });
    });
  });

  describe('When the hour is in one zone or in another', () => {
    it.each([
      ['Greenwich', ['DTSTART:20270105T090000Z', 'DTEND:20270105T100000Z'], '2027-01-05T09:00:00.000Z'],
      [
        'the one it names',
        ['DTSTART;TZID=Asia/Tokyo:20270105T090000', 'DTEND;TZID=Asia/Tokyo:20270105T100000'],
        '2027-01-05T00:00:00.000Z',
      ],
      [
        'no zone: the one of the place',
        ['DTSTART:20270105T090000', 'DTEND:20270105T100000'],
        '2027-01-05T08:00:00.000Z',
      ],
    ])('Then it is a moment of %s', (_case, lines, expected) => {
      expect.assertions(1);

      expect(read([['UID:a', 'SUMMARY:Volo', ...lines]])[0]).toContain(`Volo ${expected}/`);
    });

    it('Then an hour without a zone is in the one the calendar says is its own, when there is such a zone', () => {
      expect.assertions(2);

      const event = ['UID:a', 'SUMMARY:Volo', 'DTSTART:20270105T090000', 'DTEND:20270105T100000'];

      expect(read([event], ['X-WR-TIMEZONE:Europe/Lisbon'])).toEqual([
        'Volo 2027-01-05T09:00:00.000Z/2027-01-05T10:00:00.000Z',
      ]);
      expect(read([event], ['X-WR-TIMEZONE:Nowhere/Town'])).toEqual([
        'Volo 2027-01-05T08:00:00.000Z/2027-01-05T09:00:00.000Z',
      ]);
    });

    it('Then a flight that lands in another zone lasts what it lasts', () => {
      expect.assertions(1);

      const flight = [
        'UID:a',
        'SUMMARY:Volo',
        'DTSTART;TZID=Europe/Rome:20270108T100000',
        'DTEND;TZID=Europe/Lisbon:20270108T130000',
      ];

      expect(read([flight])).toEqual(['Volo 2027-01-08T09:00:00.000Z/2027-01-08T13:00:00.000Z']);
    });

    it('Then a zone only the file knows is read from the file', () => {
      expect.assertions(1);

      const zone = [
        'BEGIN:VTIMEZONE',
        'TZID:Sala riunioni',
        'BEGIN:STANDARD',
        'DTSTART:19700101T000000',
        'TZOFFSETFROM:+0300',
        'TZOFFSETTO:+0300',
        'END:STANDARD',
        'END:VTIMEZONE',
      ];
      const event = [
        'UID:a',
        'SUMMARY:Riunione',
        'DTSTART;TZID=Sala riunioni:20270105T120000',
        'DTEND;TZID=Sala riunioni:20270105T130000',
      ];

      expect(read([event], zone)).toEqual(['Riunione 2027-01-05T09:00:00.000Z/2027-01-05T10:00:00.000Z']);
    });
  });

  describe('When it has an appointment of whole days', () => {
    it.each([
      ['a day', ['DTSTART;VALUE=DATE:20270106', 'DTEND;VALUE=DATE:20270107'], '2027-01-06/2027-01-06'],
      ['a day without an end', ['DTSTART;VALUE=DATE:20270106'], '2027-01-06/2027-01-06'],
      ['a trip', ['DTSTART;VALUE=DATE:20270107', 'DTEND;VALUE=DATE:20270111'], '2027-01-07/2027-01-10'],
      [
        'a day that ends before it starts',
        ['DTSTART;VALUE=DATE:20270106', 'DTEND;VALUE=DATE:20270105'],
        '2027-01-06/2027-01-06',
      ],
    ])('Then %s goes to its last day, and not to the one after', (_case, lines, expected) => {
      expect.assertions(1);

      expect(read([['UID:a', 'SUMMARY:Ferie', ...lines]])).toEqual([`Ferie ${expected}`]);
    });
  });

  describe('When an appointment is at the edge of the days', () => {
    it.each([
      ['ends as they begin', '20270103T220000Z', '20270103T230000Z', false],
      ['begins before them and goes on in them', '20270103T220000Z', '20270103T233000Z', true],
      ['lasts no time, as they begin', '20270103T230000Z', '20270103T230000Z', true],
      ['begins as they end', '20270124T230000Z', '20270125T000000Z', false],
      ['begins just before they end', '20270124T225900Z', '20270125T000000Z', true],
    ])('Then one that %s is in them or not', (_case, start, end, isIn) => {
      expect.assertions(1);

      expect(read([['UID:a', 'SUMMARY:X', `DTSTART:${start}`, `DTEND:${end}`]])).toHaveLength(isIn ? 1 : 0);
    });

    it.each([
      ['20270103', '20270104', 0],
      ['20270103', '20270105', 1],
      ['20270125', '20270126', 0],
    ])('Then a whole day from %s to %s is in them %i times', (start, end, times) => {
      expect.assertions(1);

      expect(read([['UID:a', 'SUMMARY:X', `DTSTART;VALUE=DATE:${start}`, `DTEND;VALUE=DATE:${end}`]])).toHaveLength(
        times,
      );
    });

    it('Then one that ends before it starts lasts no time', () => {
      expect.assertions(1);

      expect(read([['UID:a', 'SUMMARY:X', 'DTSTART:20270105T100000Z', 'DTEND:20270105T090000Z']])).toEqual([
        'X 2027-01-05T10:00:00.000Z/2027-01-05T10:00:00.000Z',
      ]);
    });
  });

  describe('When an appointment repeats', () => {
    it('Then each time in the days is there, at the hour it has on the clock, summer or winter', () => {
      expect.assertions(2);

      expect(read([YOGA])).toEqual([
        'Yoga 2027-01-05T18:30:00.000Z/2027-01-05T19:30:00.000Z',
        'Yoga 2027-01-12T18:30:00.000Z/2027-01-12T19:30:00.000Z',
        'Yoga 2027-01-19T18:30:00.000Z/2027-01-19T19:30:00.000Z',
      ]);
      expect(read([YOGA], [], { ...THREE_WEEKS, from: '2027-03-29', to: '2027-04-01' })).toEqual([
        'Yoga 2027-03-30T17:30:00.000Z/2027-03-30T18:30:00.000Z',
      ]);
    });

    it('Then a time taken out is not there, one moved is where it was moved, and others’ changes do not touch it', () => {
      expect.assertions(1);

      const moved = [
        'UID:yoga',
        'SUMMARY:Yoga al parco',
        'RECURRENCE-ID;TZID=Europe/Rome:20270112T193000',
        'DTSTART;TZID=Europe/Rome:20270113T080000',
        'DTEND;TZID=Europe/Rome:20270113T090000',
      ];
      const ofAnother = [
        'UID:other',
        'SUMMARY:Altro',
        'RECURRENCE-ID;TZID=Europe/Rome:20270119T193000',
        'DTSTART;TZID=Europe/Rome:20270120T080000',
        'DTEND;TZID=Europe/Rome:20270120T090000',
      ];

      expect(read([[...YOGA, 'EXDATE;TZID=Europe/Rome:20270105T193000'], moved, ofAnother])).toEqual([
        'Yoga al parco 2027-01-13T07:00:00.000Z/2027-01-13T08:00:00.000Z',
        'Yoga 2027-01-19T18:30:00.000Z/2027-01-19T19:30:00.000Z',
        'Altro 2027-01-20T07:00:00.000Z/2027-01-20T08:00:00.000Z',
      ]);
    });

    it('Then one moved into the days from after them is there, and one moved out of them is not', () => {
      expect.assertions(1);

      const change = (from: string, to: string): string[] => [
        'UID:yoga',
        'SUMMARY:Yoga spostato',
        `RECURRENCE-ID;TZID=Europe/Rome:${from}T193000`,
        `DTSTART;TZID=Europe/Rome:${to}T193000`,
        `DTEND;TZID=Europe/Rome:${to}T203000`,
      ];

      expect(read([YOGA, change('20270202', '20270122'), change('20270112', '20270210')])).toEqual([
        'Yoga 2027-01-05T18:30:00.000Z/2027-01-05T19:30:00.000Z',
        'Yoga 2027-01-19T18:30:00.000Z/2027-01-19T19:30:00.000Z',
        'Yoga spostato 2027-01-22T18:30:00.000Z/2027-01-22T19:30:00.000Z',
      ]);
    });

    it('Then a single time that was cancelled is not there', () => {
      expect.assertions(1);

      const cancelled = [
        'UID:yoga',
        'SUMMARY:Yoga',
        'STATUS:CANCELLED',
        'RECURRENCE-ID;TZID=Europe/Rome:20270112T193000',
        'DTSTART;TZID=Europe/Rome:20270112T193000',
        'DTEND;TZID=Europe/Rome:20270112T203000',
      ];

      expect(read([YOGA, cancelled])).toEqual([
        'Yoga 2027-01-05T18:30:00.000Z/2027-01-05T19:30:00.000Z',
        'Yoga 2027-01-19T18:30:00.000Z/2027-01-19T19:30:00.000Z',
      ]);
    });

    it('Then a birthday is there on its day, and one whose repeats are over is not', () => {
      expect.assertions(1);

      const birthday = ['UID:b', 'SUMMARY:Compleanno', 'DTSTART;VALUE=DATE:19900110', 'RRULE:FREQ=YEARLY'];
      const over = ['UID:o', 'SUMMARY:Corso', 'DTSTART:20260901T090000Z', 'RRULE:FREQ=DAILY;COUNT=10'];

      expect(read([birthday, over])).toEqual(['Compleanno 2027-01-10/2027-01-10']);
    });

    // Twenty thousand times take a second, and many on a busy machine: what stops it here is the count, not the time.
    it('Then one that repeats without end by the minute stops, and the log says so', { timeout: 60_000 }, () => {
      expect.assertions(2);
      const warn = vi.spyOn(logger, 'warn');

      const endless = ['UID:e', 'SUMMARY:Bip', 'DTSTART:20260901T090000Z', 'RRULE:FREQ=MINUTELY'];

      expect(calendarContentOf(calendarFile([endless]), THREE_WEEKS, 60_000).appointments).toEqual([]);
      expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('repeats too many times'));
    });
  });

  describe('When a repetition rule never ends to be read', () => {
    it.each([
      ['a day of the week its step never lands on', 'FREQ=DAILY;INTERVAL=7;BYDAY=WE'],
      ['a day that does not exist', 'FREQ=DAILY;BYMONTH=2;BYMONTHDAY=30'],
      ['a week that is not in its month', 'FREQ=WEEKLY;BYWEEKNO=30;BYMONTH=1'],
    ])('Then with %s the reading stops, instead of holding the server', (_case, rule) => {
      expect.assertions(1);

      const never = ['UID:n', 'SUMMARY:Mai', 'DTSTART:20270105T090000Z', `RRULE:${rule}`];

      expect(() => calendarContentOf(calendarFile([DINNER, never]), THREE_WEEKS, 200)).toThrow('timed out');
    });

    it('Then the days it has looked at are not kept, for this reading or for the next ones', () => {
      expect.assertions(1);

      read([YOGA]);

      expect(Reflect.get(ICAL.Time, '_dowCache')).toEqual({});
    });
  });

  describe('When one of its appointments cannot be read', () => {
    it.each([
      ['a rule that contradicts itself', ['DTSTART:20270106T090000Z', 'RRULE:FREQ=WEEKLY;BYMONTHDAY=4']],
      ['a length written wrong', ['DTSTART:20270106T090000Z', 'DURATION:1H']],
      ['an empty start', ['DTSTART:']],
    ])('Then with %s the others are read, and the log says how many are left out', (_case, lines) => {
      expect.assertions(2);
      const warn = vi.spyOn(logger, 'warn');

      expect(read([['UID:odd', 'SUMMARY:Strano', ...lines], DINNER])).toEqual([
        'Cena 2027-01-05T19:00:00.000Z/2027-01-05T21:00:00.000Z',
      ]);
      expect(warn).toHaveBeenCalledExactlyOnceWith('Appointments that cannot be read are left out: 1', {
        reason: expect.any(String) as string,
      });
    });

    it('Then with nothing else to show the calendar is refused, so it keeps the last reading', () => {
      expect.assertions(1);

      const odd = ['UID:odd', 'SUMMARY:Strano', 'DTSTART:20270106T090000Z', 'DURATION:1H'];

      expect(() => read([odd])).toThrow('invalid duration');
    });

    it('Then the ones without an id are read, and each gets its own', () => {
      expect.assertions(2);

      const [, ...withoutId] = DINNER;
      const { appointments } = calendarContentOf(calendarFile([DINNER, withoutId, withoutId]), THREE_WEEKS);

      expect(appointments.map(({ title }) => title)).toEqual(['Cena', 'Cena', 'Cena']);
      expect(new Set(appointments.map(({ id }) => id)).size).toBe(3);
    });

    it('Then a day written as an hour without its hour is a whole day', () => {
      expect.assertions(1);

      expect(read([['UID:a', 'SUMMARY:Carta e cartone', 'DTSTART:20270106']])).toEqual([
        'Carta e cartone 2027-01-06/2027-01-06',
      ]);
    });
  });

  describe('When an appointment does not happen for the person', () => {
    it.each([
      ['was cancelled', ['STATUS:CANCELLED'], 0],
      ['is only a maybe', ['STATUS:TENTATIVE'], 1],
      ['was refused by them', ['ATTENDEE;PARTSTAT=DECLINED:mailto:Someone@example.com'], 0],
      ['was refused by somebody else', ['ATTENDEE;PARTSTAT=DECLINED:mailto:other@example.com'], 1],
      ['was accepted by them', ['ATTENDEE;PARTSTAT=ACCEPTED:mailto:someone@example.com'], 1],
      ['they have not answered', ['ATTENDEE:mailto:someone@example.com'], 1],
    ])('Then one that %s is left out, or not', (_case, lines, times) => {
      expect.assertions(1);

      expect(read([[...DINNER, ...lines]], OWNER)).toHaveLength(times);
    });
  });

  describe('When it is not one', () => {
    it.each([
      ['the page of a login', '<!DOCTYPE html><title>Accedi</title>'],
      ['nothing', ''],
      ['another kind of file', 'BEGIN:VCARD\r\nVERSION:4.0\r\nFN:Qualcuno\r\nEND:VCARD\r\n'],
    ])('Then %s is refused', (_case, text) => {
      expect.assertions(1);

      expect(() => calendarContentOf(text, THREE_WEEKS)).toThrow('It did not answer with a calendar');
    });

    it('Then an appointment without a start is skipped, and the others are read', () => {
      expect.assertions(1);

      expect(
        read([
          ['UID:a', 'SUMMARY:Rotto'],
          ['UID:b', 'SUMMARY:Buono', 'DTSTART:20270105T190000Z'],
        ]),
      ).toEqual(['Buono 2027-01-05T19:00:00.000Z/2027-01-05T19:00:00.000Z']);
    });
  });

  it('Then the days a calendar is kept for are more than the ones the report shows', () => {
    expect.assertions(1);

    expect(CONSTANTS.CALENDARS.DAYS_AHEAD).toBeGreaterThan(CONSTANTS.AGENDA_DAYS);
  });
});
