import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { appointments, calendars } from '@db';
import { deps, initDeps } from '@deps';
import type { Appointment, Deps } from '@models';
import { CalendarRepository } from '@repositories';
import { MONDAY } from '../mocks/day.mock.ts';
import { at } from '../support/sample-weather.ts';
import { type TestDatabase, createTestDatabase } from '../support/test-database.ts';

/**
 * @param id - its id, and its title.
 * @param start - when it starts.
 * @param end - when it ends.
 * @returns an appointment with an hour.
 */
function timed(id: string, start: string, end: string): Appointment {
  return { id, title: id, where: null, allDay: false, start: new Date(start), end: new Date(end) };
}

/**
 * @param id - its id, and its title.
 * @param firstDay - its first day.
 * @param lastDay - its last one.
 * @returns an appointment of whole days.
 */
function whole(id: string, firstDay: string, lastDay: string): Appointment {
  return { id, title: id, where: 'Mare', allDay: true, firstDay, lastDay };
}

// On a real Postgres: what matters here is which appointments the days catch, and what a new reading leaves.
describe('Given the calendars', () => {
  const repository = new CalendarRepository();
  // Monday and the day after, in Rome.
  const twoDays = { from: MONDAY, to: '2027-01-06', start: at(0), end: at(48) };
  const readAt = new Date('2027-01-04T06:00:00Z');
  let bound: Deps;
  let testDatabase: TestDatabase;

  beforeAll(async () => {
    bound = deps();
    testDatabase = await createTestDatabase();
  });

  beforeEach(async () => {
    initDeps({ ...bound, database: testDatabase.database });
    await testDatabase.database.delete(calendars);
  });

  afterEach(() => {
    initDeps(bound);
  });

  afterAll(async () => {
    await testDatabase.drop();
  });

  /**
   * @param keys - the calendars to read.
   * @returns the ids of the appointments of the two days, in order.
   */
  async function found(keys = ['home']): Promise<string[]> {
    return (await repository.appointments(keys, twoDays)).map(({ id }) => id).sort();
  }

  describe('When one has answered', () => {
    it('Then it is there with its name and when, and its appointments as they were', async () => {
      expect.assertions(2);
      const dentist = { ...timed('dentist', '2027-01-04T16:00:00Z', '2027-01-04T17:00:00Z'), where: 'Via Roma 1' };
      const trip = whole('trip', '2027-01-05', '2027-01-09');
      await repository.save('home', { name: 'Casa', appointments: [dentist, trip] }, readAt);

      await expect(repository.list(['home', 'work'])).resolves.toEqual([{ key: 'home', name: 'Casa', readAt }]);
      await expect(repository.appointments(['home'], twoDays)).resolves.toEqual([
        { ...dentist, id: 'home/dentist' },
        { ...trip, id: 'home/trip' },
      ]);
    });

    it('Then a new answer takes the place of the one before, and leaves the other calendars alone', async () => {
      expect.assertions(2);
      const later = new Date('2027-01-04T07:00:00Z');
      const day = whole('day', '2027-01-04', '2027-01-04');
      await repository.save(
        'home',
        { name: 'Casa', appointments: [day, whole('gone', '2027-01-04', '2027-01-04')] },
        readAt,
      );
      await repository.save('work', { name: null, appointments: [day] }, readAt);
      await repository.save('home', { name: 'Casa nuova', appointments: [day] }, later);

      await expect(found(['home', 'work'])).resolves.toEqual(['home/day', 'work/day']);
      await expect(repository.list(['home'])).resolves.toEqual([{ key: 'home', name: 'Casa nuova', readAt: later }]);
    });

    it('Then an answer that cannot be saved whole leaves the one before', async () => {
      expect.assertions(2);
      const day = whole('day', '2027-01-04', '2027-01-04');
      await repository.save('home', { name: 'Casa', appointments: [day] }, readAt);

      await expect(
        repository.save(
          'home',
          { name: 'Casa', appointments: [whole('new', '2027-01-04', '2027-01-04'), day, day] },
          readAt,
        ),
      ).rejects.toThrow();
      await expect(found()).resolves.toEqual(['home/day']);
    });

    it('Then a busy calendar is saved whole, in more than one go', async () => {
      expect.assertions(1);
      const many = Array.from({ length: 2_500 }, (_, index) => whole(`day-${index}`, '2027-01-04', '2027-01-04'));
      await repository.save('home', { name: null, appointments: many }, readAt);

      await expect(testDatabase.database.$count(appointments)).resolves.toBe(2_500);
    });
  });

  describe('When the appointments of some days are read', () => {
    it.each([
      ['before', timed('a', '2027-01-03T20:00:00Z', '2027-01-03T22:00:00Z'), false],
      ['before, up to the first moment', timed('a', '2027-01-03T20:00:00Z', '2027-01-03T23:00:00Z'), false],
      ['across the first midnight', timed('a', '2027-01-03T20:00:00Z', '2027-01-04T01:00:00Z'), true],
      ['with no length, at the first moment', timed('a', '2027-01-03T23:00:00Z', '2027-01-03T23:00:00Z'), true],
      ['longer than the days', timed('a', '2027-01-01T20:00:00Z', '2027-01-09T01:00:00Z'), true],
      ['across the last midnight', timed('a', '2027-01-05T22:00:00Z', '2027-01-06T01:00:00Z'), true],
      ['from the moment they end', timed('a', '2027-01-05T23:00:00Z', '2027-01-06T01:00:00Z'), false],
      ['of whole days, before', whole('a', '2027-01-01', '2027-01-03'), false],
      ['of whole days, up to the first', whole('a', '2027-01-01', '2027-01-04'), true],
      ['of whole days, from the last', whole('a', '2027-01-05', '2027-01-20'), true],
      ['of whole days, after', whole('a', '2027-01-06', '2027-01-20'), false],
    ])('Then one %s is among them, or not', async (_case, appointment, isIn) => {
      expect.assertions(1);
      await repository.save('home', { name: null, appointments: [appointment] }, readAt);

      await expect(found()).resolves.toEqual(isIn ? ['home/a'] : []);
    });

    it('Then a row that is neither of hours nor of days, which only a hand could write, is left out', async () => {
      expect.assertions(1);
      await repository.save('home', { name: null, appointments: [] }, readAt);
      await testDatabase.database
        .insert(appointments)
        .values({ calendarKey: 'home', id: 'broken', title: 'Rotto', startAt: twoDays.start, lastDay: '2027-01-04' });

      await expect(found()).resolves.toEqual([]);
    });
  });

  describe('When a calendar is not connected any more', () => {
    it('Then it is forgotten with its appointments, and it was not read from the moment it was taken out', async () => {
      expect.assertions(4);
      const day = whole('day', '2027-01-04', '2027-01-04');
      await repository.save('home', { name: null, appointments: [day] }, readAt);
      await repository.save('work', { name: null, appointments: [day] }, readAt);

      await expect(found(['work'])).resolves.toEqual(['work/day']);

      await repository.keepOnly(['work']);

      await expect(testDatabase.database.$count(appointments)).resolves.toBe(1);

      await repository.keepOnly([]);

      await expect(testDatabase.database.$count(calendars)).resolves.toBe(0);
      await expect(found([])).resolves.toEqual([]);
    });
  });
});
