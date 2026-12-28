import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { forecasts as forecastTable, places } from '@db';
import { deps, initDeps } from '@deps';
import type { Deps } from '@models';
import { ForecastRepository, PlaceRepository } from '@repositories';
import { HERE, ISLAND, TOWN } from '../mocks/place.mock.ts';
import { at, sampleForecast } from '../support/sample-weather.ts';
import { type TestDatabase, createTestDatabase } from '../support/test-database.ts';

// On a real Postgres: what matters here is which place comes first, and what goes with it.
describe('Given the places that were chosen', () => {
  const city = { ...TOWN, id: 2, name: 'Città', area: null };
  const repository = new PlaceRepository();
  const forecasts = new ForecastRepository();
  let bound: Deps;
  let testDatabase: TestDatabase;

  beforeAll(async () => {
    bound = deps();
    testDatabase = await createTestDatabase();
  });

  beforeEach(async () => {
    initDeps({ ...bound, database: testDatabase.database });
    await testDatabase.database.delete(places);
    await testDatabase.database.delete(forecastTable);
  });

  afterEach(() => {
    initDeps(bound);
  });

  afterAll(async () => {
    await testDatabase.drop();
  });

  describe('When none was chosen yet', () => {
    it('Then the list is empty', async () => {
      expect.assertions(1);

      await expect(repository.list(5)).resolves.toEqual([]);
    });
  });

  describe('When some were', () => {
    it('Then the last one chosen comes first, as it was given', async () => {
      expect.assertions(2);
      await repository.choose(TOWN, at(1));
      await repository.choose(city, at(2));

      await expect(repository.list(5)).resolves.toEqual([city, TOWN]);
      await expect(repository.list(1)).resolves.toEqual([city]);
    });

    it('Then one chosen again goes first, once, with the data it has now', async () => {
      expect.assertions(1);
      await repository.choose(TOWN, at(1));
      await repository.choose(city, at(2));
      await repository.choose({ ...TOWN, name: 'Borgo Nuovo' }, at(3));

      await expect(repository.list(5)).resolves.toEqual([{ ...TOWN, name: 'Borgo Nuovo' }, city]);
    });
  });

  describe('When the report is for the point a device is at', () => {
    const next = { ...HERE, id: HERE.id - 9, longitude: 11.29 };

    beforeEach(async () => {
      await repository.choose(TOWN, at(1));
      await forecasts.save(TOWN.id, { readAt: at(1), forecast: sampleForecast() });
      await repository.choose(HERE, at(2));
      await forecasts.save(HERE.id, { readAt: at(2), forecast: sampleForecast() });
    });

    it.each([
      ['another point', next, [next, TOWN]],
      ['a town', city, [city, TOWN]],
    ])('Then with %s it goes away, and so does its forecast', async (_case, place, left) => {
      expect.assertions(3);

      await repository.choose(place, at(3));

      await expect(repository.list(5)).resolves.toEqual(left);
      await expect(forecasts.find(HERE.id)).resolves.toBeNull();
      await expect(forecasts.find(TOWN.id)).resolves.not.toBeNull();
    });

    it('Then the same point keeps its forecast, and can get its name', async () => {
      expect.assertions(2);

      await repository.choose({ ...HERE, name: 'Borgo Basso' }, at(3));

      await expect(repository.list(5)).resolves.toEqual([{ ...HERE, name: 'Borgo Basso' }, TOWN]);
      await expect(forecasts.find(HERE.id)).resolves.not.toBeNull();
    });
  });

  describe('When a place has a forecast', () => {
    it('Then the last one saved is read, whole, and each place has its own', async () => {
      expect.assertions(2);
      await repository.choose(TOWN, at(1));
      await repository.choose(city, at(2));
      await forecasts.save(TOWN.id, { readAt: at(1), forecast: sampleForecast(() => ({ temperature: null })) });
      await forecasts.save(TOWN.id, { readAt: at(2), forecast: sampleForecast() });

      await expect(forecasts.find(TOWN.id)).resolves.toEqual({ readAt: at(2), forecast: sampleForecast() });
      await expect(forecasts.find(city.id)).resolves.toBeNull();
    });

    it('Then a place nobody has chosen may have one too: somebody is going there', async () => {
      expect.assertions(2);
      await forecasts.save(ISLAND.id, { readAt: at(1), forecast: sampleForecast() });

      await expect(forecasts.find(ISLAND.id)).resolves.toEqual({ readAt: at(1), forecast: sampleForecast() });
      await expect(repository.list(5)).resolves.toEqual([]);
    });
  });
});
