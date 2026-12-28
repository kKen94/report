import { describe, expect, it } from 'vitest';
import { agendaOf } from '@helpers';
import type { Appointment } from '@models';
import { WEEK } from '../mocks/day.mock.ts';

/**
 * @param title - its title, which is its id too.
 * @param start - when it starts.
 * @param end - when it ends.
 * @returns an appointment with an hour.
 */
function timed(title: string, start: string, end: string): Appointment {
  return { id: title, title, where: null, allDay: false, start: new Date(start), end: new Date(end) };
}

/**
 * @param title - its title, which is its id too.
 * @param firstDay - its first day.
 * @param lastDay - its last one.
 * @returns an appointment of whole days.
 */
function whole(title: string, firstDay: string, lastDay: string): Appointment {
  return { id: title, title, where: null, allDay: true, firstDay, lastDay };
}

/**
 * @param appointments - the appointments.
 * @param window - the days.
 * @returns the titles of each day.
 */
function read(appointments: Appointment[], window = WEEK): Record<string, string[]> {
  return Object.fromEntries(
    agendaOf(appointments, window).map(day => [day.day, day.appointments.map(({ title }) => title)]),
  );
}

describe('Given the appointments of some days', () => {
  describe('When they are put in their days', () => {
    it('Then the whole days come first, then the others as they start, and the empty days are left out', () => {
      expect.assertions(1);

      const cinema = timed('Cinema', '2027-01-05T20:00:00Z', '2027-01-05T22:00:00Z');
      const dentist = timed('Dentista', '2027-01-05T08:00:00Z', '2027-01-05T09:00:00Z');
      const gym = timed('Allenamento', '2027-01-05T08:00:00Z', '2027-01-05T10:00:00Z');

      expect(read([cinema, dentist, gym, whole('Ferie', '2027-01-05', '2027-01-05')])).toEqual({
        '2027-01-05': ['Ferie', 'Allenamento', 'Dentista', 'Cinema'],
      });
    });

    it('Then the days are in order, whatever the order of the appointments', () => {
      expect.assertions(1);

      const days = agendaOf(
        [
          whole('B', '2027-01-08', '2027-01-08'),
          whole('A', '2027-01-05', '2027-01-05'),
          whole('C', '2027-01-10', '2027-01-10'),
        ],
        WEEK,
      );

      expect(days.map(({ day }) => day)).toEqual(['2027-01-05', '2027-01-08', '2027-01-10']);
    });

    it('Then one of many days is in each of them that is asked for', () => {
      expect.assertions(1);

      expect(read([whole('Viaggio', '2027-01-02', '2027-01-05'), whole('Mostra', '2027-01-09', '2027-01-20')])).toEqual(
        {
          '2027-01-04': ['Viaggio'],
          '2027-01-05': ['Viaggio'],
          '2027-01-09': ['Mostra'],
          '2027-01-10': ['Mostra'],
        },
      );
    });

    it('Then a night that goes on after midnight is in two days, and one that ends at midnight in one', () => {
      expect.assertions(1);

      const party = timed('Festa', '2027-01-05T21:00:00Z', '2027-01-06T01:00:00Z');
      const dinner = timed('Cena', '2027-01-07T19:00:00Z', '2027-01-07T23:00:00Z');
      const alarm = timed('Sveglia', '2027-01-08T23:00:00Z', '2027-01-08T23:00:00Z');

      expect(read([party, dinner, alarm])).toEqual({
        '2027-01-05': ['Festa'],
        '2027-01-06': ['Festa'],
        '2027-01-07': ['Cena'],
        '2027-01-09': ['Sveglia'],
      });
    });

    it('Then the day is the one of the place: the same hour is another day in Tokyo', () => {
      expect.assertions(2);

      const dinner = timed('Cena', '2027-01-07T19:00:00Z', '2027-01-07T21:00:00Z');

      expect(Object.keys(read([dinner]))).toEqual(['2027-01-07']);
      expect(Object.keys(read([dinner], { ...WEEK, timeZone: 'Asia/Tokyo' }))).toEqual(['2027-01-08']);
    });
  });

  describe('When two calendars have the same one', () => {
    it('Then it is there once, and one with another time or another title is another', () => {
      expect.assertions(1);

      const dinner = timed('Cena', '2027-01-07T19:00:00Z', '2027-01-07T21:00:00Z');
      const later = timed('Cena', '2027-01-07T20:00:00Z', '2027-01-07T21:00:00Z');

      expect(
        read([
          dinner,
          { ...dinner, id: 'the same, from another calendar' },
          later,
          whole('Ferie', '2027-01-07', '2027-01-07'),
          { ...whole('Ferie', '2027-01-07', '2027-01-07'), id: 'again' },
        ]),
      ).toEqual({ '2027-01-07': ['Ferie', 'Cena', 'Cena'] });
    });

    it('Then the copy that says where stays, whichever comes first, and of two alike always the same one', () => {
      expect.assertions(4);

      const bare = timed('Cena', '2027-01-07T19:00:00Z', '2027-01-07T21:00:00Z');
      const placed = { ...bare, id: 'a copy that says where', where: 'Via Corta 3, Borgo' };
      const alike = { ...placed, id: 'another copy that says where' };

      for (const copies of [
        [bare, placed],
        [placed, bare],
      ]) {
        expect(agendaOf(copies, WEEK)).toEqual([{ day: '2027-01-07', appointments: [placed] }]);
      }

      for (const copies of [
        [alike, placed],
        [placed, alike],
      ]) {
        expect(agendaOf(copies, WEEK)).toEqual([{ day: '2027-01-07', appointments: [alike] }]);
      }
    });
  });
});
