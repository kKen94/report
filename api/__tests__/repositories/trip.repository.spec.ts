import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { trips } from '@db';
import { deps, initDeps } from '@deps';
import type { Deps } from '@models';
import { TripRepository } from '@repositories';
import { MONDAY } from '../mocks/day.mock.ts';
import { TOWN } from '../mocks/place.mock.ts';
import { HUT, NEW_TRIP } from '../mocks/trip.mock.ts';
import { type TestDatabase, createTestDatabase } from '../support/test-database.ts';

// On a real Postgres: what matters here is which rows each query touches, and that a trip comes back as it was written.
describe('Given the trips', () => {
  const repository = new TripRepository();
  let bound: Deps;
  let testDatabase: TestDatabase;

  beforeAll(async () => {
    bound = deps();
    testDatabase = await createTestDatabase();
  });

  beforeEach(async () => {
    initDeps({ ...bound, database: testDatabase.database });
    await testDatabase.database.delete(trips);
  });

  afterEach(() => {
    initDeps(bound);
  });

  afterAll(async () => {
    await testDatabase.drop();
  });

  describe('When they are listed', () => {
    it('Then the nearest comes first, the one that ends today is there, and the ones that are over are not', async () => {
      expect.assertions(1);
      const { trip: far } = await repository.add(NEW_TRIP);
      const { trip: near } = await repository.add({ ...NEW_TRIP, name: 'Terme', firstDay: '2027-01-16' });
      const { trip: ending } = await repository.add({
        ...NEW_TRIP,
        name: 'Capodanno',
        firstDay: '2026-12-30',
        lastDay: MONDAY,
      });
      const { trip: together } = await repository.add({ ...NEW_TRIP, name: 'Un altro' });
      await repository.add({ ...NEW_TRIP, name: 'Mercatini', firstDay: '2026-12-10', lastDay: '2027-01-03' });

      await expect(repository.list(MONDAY)).resolves.toEqual([ending, near, far, together]);
    });
  });

  describe('When one is added', () => {
    it('Then it is there as it was written, place and stays included, with an id of its own', async () => {
      expect.assertions(2);

      const added = await repository.add(NEW_TRIP);

      expect(added).toEqual({ trip: { id: expect.any(Number) as number, ...NEW_TRIP }, isNew: true });
      await expect(repository.list(MONDAY)).resolves.toEqual([added.trip]);
    });

    it('Then the same one again is the one that is there, as it was, even at the same moment', async () => {
      expect.assertions(4);
      const again = { ...NEW_TRIP, name: 'GIRO dell’Isola', note: null, stays: [] };

      const added = await Promise.all([repository.add(NEW_TRIP), repository.add(NEW_TRIP)]);
      const last = await repository.add(again);

      expect(added.map(({ isNew }) => isNew).toSorted()).toEqual([false, true]);
      expect(new Set([...added, last].map(({ trip }) => trip.id)).size).toBe(1);
      expect(last).toMatchObject({ trip: NEW_TRIP, isNew: false });
      await expect(testDatabase.database.$count(trips)).resolves.toBe(1);
    });

    it('Then the same name on another day is another trip', async () => {
      expect.assertions(1);
      await repository.add(NEW_TRIP);
      await repository.add({ ...NEW_TRIP, firstDay: '2027-02-07' });

      await expect(testDatabase.database.$count(trips)).resolves.toBe(2);
    });
  });

  describe('When one is written over', () => {
    it('Then it is the new one, whole, and the others stay', async () => {
      expect.assertions(2);
      const { trip: other } = await repository.add({ ...NEW_TRIP, name: 'Un altro' });
      const { trip } = await repository.add(NEW_TRIP);
      const { id, ...held } = trip;
      const changed = { ...held, name: 'Giro', place: TOWN, note: null, stays: [HUT], lastDay: '2027-02-12' };

      await expect(repository.change(id, () => changed)).resolves.toEqual({ id, ...changed });
      await expect(repository.list(MONDAY)).resolves.toEqual([other, { id, ...changed }]);
    });

    it('Then one that is not there is not written', async () => {
      expect.assertions(2);

      await expect(repository.change(999, () => NEW_TRIP)).resolves.toBeNull();
      await expect(testDatabase.database.$count(trips)).resolves.toBe(0);
    });

    it('Then of two changes made at once the second finds what the first has written', async () => {
      expect.assertions(1);
      const {
        trip: { id, ...held },
      } = await repository.add(NEW_TRIP);

      await Promise.all([
        repository.change(id, ({ stays }) => ({ ...held, stays, place: TOWN })),
        repository.change(id, ({ place }) => ({ ...held, place, stays: [HUT] })),
      ]);

      await expect(repository.list(MONDAY)).resolves.toEqual([{ id, ...held, place: TOWN, stays: [HUT] }]);
    });

    it('Then a change that is refused writes nothing', async () => {
      expect.assertions(2);
      const { trip } = await repository.add(NEW_TRIP);
      const refused = repository.change(trip.id, () => {
        throw new Error('Refused');
      });

      await expect(refused).rejects.toThrow('Refused');
      await expect(repository.list(MONDAY)).resolves.toEqual([trip]);
    });
  });

  describe('When one is taken out', () => {
    it('Then it comes back once, and the others stay', async () => {
      expect.assertions(3);
      const { trip: kept } = await repository.add({ ...NEW_TRIP, name: 'Un altro' });
      const { trip } = await repository.add(NEW_TRIP);

      await expect(repository.remove(trip.id)).resolves.toEqual(trip);
      await expect(repository.remove(trip.id)).resolves.toBeNull();
      await expect(repository.list(MONDAY)).resolves.toEqual([kept]);
    });
  });
});
