import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { parcels } from '@db';
import { deps, initDeps } from '@deps';
import type { Deps, NewParcel, Parcel } from '@models';
import { ParcelRepository } from '@repositories';
import { BOOTS, LAMP } from '../mocks/parcel.mock.ts';
import { at } from '../support/sample-weather.ts';
import { type TestDatabase, createTestDatabase } from '../support/test-database.ts';

// On a real Postgres: what matters here is which rows each query touches, and which it leaves alone.
describe('Given the parcels', () => {
  const repository = new ParcelRepository();
  // The midnight today began at.
  const today = at(0);
  let bound: Deps;
  let testDatabase: TestDatabase;

  /**
   * Writes a parcel, over the one the repository finds for it.
   *
   * @param parcel - the parcel.
   * @returns the parcel as it is now.
   */
  function write(parcel: NewParcel): Promise<Parcel> {
    return repository.save(parcel, () => parcel);
  }

  beforeAll(async () => {
    bound = deps();
    testDatabase = await createTestDatabase();
  });

  beforeEach(async () => {
    initDeps({ ...bound, database: testDatabase.database });
    await testDatabase.database.delete(parcels);
  });

  afterEach(() => {
    initDeps(bound);
  });

  afterAll(async () => {
    await testDatabase.drop();
  });

  describe('When they are listed', () => {
    it('Then the nearest comes first, and last the ones with no day; who arrived before today is left out', async () => {
      expect.assertions(1);
      const someday = await write(BOOTS);
      const lamp = await write(LAMP);
      const book = await write({ ...BOOTS, title: 'Libro', day: '2027-01-05' });
      const cup = await write({ ...BOOTS, title: 'Tazza', day: '2027-01-08' });
      const old = await write({ ...BOOTS, title: 'Vaso', day: '2027-01-03' });
      await repository.setArrived(old.id, new Date(today.getTime() - 1));
      const arrived = await repository.setArrived(cup.id, today);

      await expect(repository.list(today)).resolves.toEqual([book, lamp, arrived, someday]);
    });
  });

  describe('When one is written', () => {
    it('Then a new one is there, with an id of its own and all of what is known', async () => {
      expect.assertions(2);

      const added = await repository.save({ title: 'Lampada', code: 'LAMP123' }, there => {
        expect(there).toBeNull();

        return LAMP;
      });

      expect(added).toEqual({ id: expect.any(Number) as number, ...LAMP });
    });

    it('Then it is found by its id, whatever else is told, and only it changes', async () => {
      expect.assertions(3);
      const boots = await write(BOOTS);
      const lamp = await write(LAMP);

      const changed = await repository.save({ id: boots.id, title: 'Lampada', code: 'LAMP123' }, there => {
        expect(there).toEqual(boots);

        return { ...BOOTS, title: 'Stivali' };
      });

      expect(changed).toEqual({ ...boots, title: 'Stivali' });
      await expect(repository.list(today)).resolves.toEqual([lamp, changed]);
    });

    it.each([
      ['the same code', { title: 'Altro', code: 'LAMP123' }, 'Lampada'],
      ['the same code before the same title', { title: 'Scarponi', code: 'LAMP123' }, 'Lampada'],
      [
        'the same title, whatever its capitals, for one that had no code yet',
        { title: 'SCARPONI', code: 'X' },
        'Scarponi',
      ],
      ['the same title, for one that is told without its code', { title: 'lampada' }, 'Lampada'],
      ['another code with the same title', { title: 'Lampada', code: 'X' }, undefined],
      ['nothing of the ones there', { title: 'Altro', code: 'X' }, undefined],
      ['an id that is not there', { id: 0, title: 'Lampada', code: 'LAMP123' }, undefined],
    ])('Then by %s it is the one it has to be', async (_case, key, title) => {
      expect.assertions(1);
      await write(BOOTS);
      await write(LAMP);

      await repository.save(key, there => {
        expect(there?.title).toBe(title);

        return BOOTS;
      });
    });

    it('Then one that has arrived is found by its code, and not by its title', async () => {
      expect.assertions(2);
      const lamp = await write(LAMP);
      const arrived = await repository.setArrived(lamp.id, today);

      await repository.save({ title: 'Lampada', code: 'LAMP123' }, there => {
        expect(there).toEqual(arrived);

        return LAMP;
      });
      await repository.setArrived(lamp.id, today);
      await repository.save({ title: 'Lampada' }, there => {
        expect(there).toBeNull();

        return LAMP;
      });
    });

    it('Then of two changes made at once none is lost', async () => {
      expect.assertions(2);
      const { id } = await write(BOOTS);
      const over =
        (told: Partial<NewParcel>) =>
        (there: Parcel | null): NewParcel => {
          const { id: _id, ...held } = { id: 0, ...BOOTS, ...there };
          return { ...held, ...told };
        };

      await Promise.all([
        repository.save({ id, title: '' }, over({ note: 'Al portone' })),
        repository.save({ id, title: '' }, over({ courier: 'Corriere Lento' })),
        repository.save({ title: 'Scarponi' }, over({ day: '2027-01-05' })),
      ]);

      await expect(repository.list(today)).resolves.toEqual([
        { id, ...BOOTS, note: 'Al portone', courier: 'Corriere Lento', day: '2027-01-05' },
      ]);
      await expect(testDatabase.database.$count(parcels)).resolves.toBe(1);
    });

    it('Then what refuses it leaves everything as it was', async () => {
      expect.assertions(2);
      const boots = await write(BOOTS);

      await expect(
        repository.save({ title: 'Scarponi' }, () => {
          throw new Error('a rule');
        }),
      ).rejects.toThrow('a rule');
      await expect(repository.list(today)).resolves.toEqual([boots]);
    });
  });

  describe('When one arrives', () => {
    it('Then it can be taken back, and one that is not there changes nothing', async () => {
      expect.assertions(3);
      const boots = await write(BOOTS);

      await expect(repository.setArrived(boots.id, today)).resolves.toEqual({ ...boots, arrivedAt: today });
      await expect(repository.setArrived(boots.id, null)).resolves.toEqual(boots);
      await expect(repository.setArrived(0, today)).resolves.toBeNull();
    });

    it('Then it is forgotten after a while, and the ones on their way never', async () => {
      expect.assertions(1);
      const boots = await write(BOOTS);
      const lamp = await write(LAMP);
      const book = await write({ ...BOOTS, title: 'Libro' });
      await repository.setArrived(lamp.id, new Date(today.getTime() - 1));
      const kept = await repository.setArrived(book.id, today);

      await repository.forget(today);

      await expect(repository.list(new Date(0))).resolves.toEqual([boots, kept]);
    });
  });
});
