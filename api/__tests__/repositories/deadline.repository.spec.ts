import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { deadlines } from '@db';
import { deps, initDeps } from '@deps';
import type { Deps } from '@models';
import { DeadlineRepository } from '@repositories';
import { TAX } from '../mocks/deadline.mock.ts';
import { at } from '../support/sample-weather.ts';
import { type TestDatabase, createTestDatabase } from '../support/test-database.ts';

// On a real Postgres: what matters here is which rows each query touches, and which it leaves alone.
describe('Given the deadlines', () => {
  const repository = new DeadlineRepository();
  // The midnight today began at.
  const today = at(0);
  let bound: Deps;
  let testDatabase: TestDatabase;

  beforeAll(async () => {
    bound = deps();
    testDatabase = await createTestDatabase();
  });

  beforeEach(async () => {
    initDeps({ ...bound, database: testDatabase.database });
    await testDatabase.database.delete(deadlines);
  });

  afterEach(() => {
    initDeps(bound);
  });

  afterAll(async () => {
    await testDatabase.drop();
  });

  describe('When they are listed', () => {
    it('Then the nearest comes first, and the ones done before today are left out', async () => {
      expect.assertions(1);
      const later = await repository.add({ ...TAX, title: 'Tagliando', day: '2027-02-10' });
      const first = await repository.add(TAX);
      const second = await repository.add({ ...TAX, title: 'Bolletta' });
      const late = await repository.add({ ...TAX, title: 'Tessera', day: '2026-12-31' });
      const old = await repository.add({ ...TAX, title: 'Regali' });
      await repository.change(old.id, { doneAt: new Date(today.getTime() - 1) });
      const doneToday = await repository.change(later.id, { doneAt: today });

      await expect(repository.list(today)).resolves.toEqual([late, first, second, doneToday]);
    });
  });

  describe('When one is added', () => {
    it('Then it is there, still to do, with an id of its own', async () => {
      expect.assertions(1);

      await expect(repository.add({ ...TAX, note: 'Alle poste' })).resolves.toEqual({
        id: expect.any(Number) as number,
        title: 'Pagare il bollo',
        day: '2027-01-31',
        note: 'Alle poste',
        doneAt: null,
      });
    });

    it('Then the same one again is the one that is there, whatever its capitals, even at the same moment', async () => {
      expect.assertions(2);
      const again = { ...TAX, title: 'pagare il BOLLO' };

      const added = await Promise.all([repository.add(TAX), repository.add(again), repository.add(TAX)]);

      expect(new Set(added.map(({ id }) => id)).size).toBe(1);
      await expect(testDatabase.database.$count(deadlines)).resolves.toBe(1);
    });

    it('Then a new note takes the place of the old one, and no note leaves it', async () => {
      expect.assertions(2);
      await repository.add({ ...TAX, note: 'Alle poste' });

      await expect(repository.add(TAX)).resolves.toMatchObject({ note: 'Alle poste' });
      await expect(repository.add({ ...TAX, note: 'Dall’app' })).resolves.toMatchObject({ note: 'Dall’app' });
    });

    it('Then one of another day is another, and so is one that was done already', async () => {
      expect.assertions(1);
      const { id } = await repository.add(TAX);
      await repository.change(id, { doneAt: today });
      await repository.add(TAX);
      await repository.add({ ...TAX, day: '2028-01-31' });

      await expect(testDatabase.database.$count(deadlines)).resolves.toBe(3);
    });
  });

  describe('When one is changed', () => {
    it('Then only what is given changes, and nothing given changes nothing', async () => {
      expect.assertions(4);
      const other = await repository.add({ ...TAX, title: 'Altro' });
      const { id } = await repository.add({ ...TAX, note: 'Alle poste' });

      await expect(repository.change(id, { day: '2027-02-28' })).resolves.toEqual({
        id,
        title: 'Pagare il bollo',
        day: '2027-02-28',
        note: 'Alle poste',
        doneAt: null,
      });
      await expect(repository.change(id, { note: null, title: 'Bollo' })).resolves.toMatchObject({
        note: null,
        title: 'Bollo',
      });
      await expect(repository.change(id, { title: undefined })).resolves.toMatchObject({ title: 'Bollo' });
      await expect(repository.list(today)).resolves.toContainEqual(other);
    });

    it('Then one that is not there changes nothing', async () => {
      expect.assertions(1);

      await expect(repository.change(999, { title: 'Nessuno' })).resolves.toBeNull();
    });
  });

  describe('When one is taken out', () => {
    it('Then it comes back once, and the others stay', async () => {
      expect.assertions(3);
      const kept = await repository.add({ ...TAX, title: 'Altro' });
      const wrong = await repository.add(TAX);

      await expect(repository.remove(wrong.id)).resolves.toEqual(wrong);
      await expect(repository.remove(wrong.id)).resolves.toBeNull();
      await expect(repository.list(today)).resolves.toEqual([kept]);
    });
  });
});
