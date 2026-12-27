import { eq } from 'drizzle-orm';
import { type PgTable, getTableConfig } from 'drizzle-orm/pg-core';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { appointments, calendars, deadlines, forecasts, places } from '@db';
import { deps, initDeps } from '@deps';
import type { Deps } from '@models';
import { calendarRepository, forecastRepository, placeRepository } from '@repositories';
import { TOWN, at, sampleForecast } from '../support/sample-weather.ts';
import { type TestDatabase, createTestDatabase } from '../support/test-database.ts';

/** Another place, next to the town of the samples. */
const CITY = { ...TOWN, id: 2, name: 'Città' };

/**
 * Reads what the rows of a table belong to.
 *
 * @param table - the table.
 * @returns for each foreign key its columns, the ones it points at, and what happens when that row is deleted.
 */
const belongingsOf = (table: PgTable): unknown[] =>
  getTableConfig(table).foreignKeys.map(foreignKey => {
    const { columns, foreignTable, foreignColumns } = foreignKey.reference();
    return {
      from: columns.map(({ name }) => name),
      to: [getTableConfig(foreignTable).name, ...foreignColumns.map(({ name }) => name)],
      onDelete: foreignKey.onDelete,
    };
  });

describe('Given the tables of the report', () => {
  describe('When their definition is read', () => {
    it('Then a forecast belongs to its place, which has one', () => {
      expect.assertions(2);

      expect(belongingsOf(forecasts)).toEqual([{ from: ['place_id'], to: ['places', 'id'], onDelete: 'cascade' }]);
      expect(forecasts.placeId.primary).toBe(true);
    });

    it('Then an appointment belongs to its calendar, where nothing else has its id', () => {
      expect.assertions(2);

      expect(belongingsOf(appointments)).toEqual([
        { from: ['calendar_key'], to: ['calendars', 'key'], onDelete: 'cascade' },
      ]);
      expect(getTableConfig(appointments).primaryKeys.map(({ columns }) => columns.map(({ name }) => name))).toEqual([
        ['calendar_key', 'id'],
      ]);
    });

    it('Then the deadlines are found by their day', () => {
      expect.assertions(1);

      const { indexes } = getTableConfig(deadlines);

      expect(indexes.map(({ config }) => config.columns.map(column => 'name' in column && column.name))).toEqual([
        ['day'],
      ]);
    });
  });

  // On a real Postgres, which is what deletes the rows.
  describe('When what they belong to is deleted', () => {
    let bound: Deps;
    let testDatabase: TestDatabase;

    beforeAll(async () => {
      bound = deps();
      testDatabase = await createTestDatabase();
    });

    beforeEach(() => {
      initDeps({ ...bound, database: testDatabase.database });
    });

    afterEach(() => {
      initDeps(bound);
    });

    afterAll(async () => {
      await testDatabase.drop();
    });

    it('Then the forecast goes with its place, and the other places keep theirs', async () => {
      expect.assertions(2);
      const saved = { readAt: at(1), forecast: sampleForecast() };
      for (const place of [TOWN, CITY]) {
        await placeRepository.choose(place, at(1));
        await forecastRepository.save(place.id, saved);
      }

      await testDatabase.database.delete(places).where(eq(places.id, CITY.id));

      await expect(forecastRepository.find(CITY.id)).resolves.toBeNull();
      await expect(forecastRepository.find(TOWN.id)).resolves.toEqual(saved);
    });

    it('Then the appointments go with their calendar, and the other calendars keep theirs', async () => {
      expect.assertions(1);
      const dinner = {
        id: 'dinner',
        title: 'Cena',
        where: null,
        allDay: true,
        firstDay: '2027-01-04',
        lastDay: '2027-01-04',
      } as const;
      await calendarRepository.save('home', { name: 'Casa', appointments: [dinner] }, at(1));
      await calendarRepository.save('work', { name: 'Lavoro', appointments: [dinner] }, at(1));

      await testDatabase.database.delete(calendars).where(eq(calendars.key, 'work'));

      await expect(testDatabase.database.select({ key: appointments.calendarKey }).from(appointments)).resolves.toEqual(
        [{ key: 'home' }],
      );
    });
  });
});
