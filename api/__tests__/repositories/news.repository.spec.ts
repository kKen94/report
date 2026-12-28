import { eq } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { news } from '@db';
import { deps, initDeps } from '@deps';
import type { Deps } from '@models';
import { NewsRepository } from '@repositories';
import { BOOK, FILM, NEWS_DAY } from '../mocks/news.mock.ts';
import { type TestDatabase, createTestDatabase } from '../support/test-database.ts';

// On a real Postgres: what matters here is which rows each query touches, and that the news come back as they were.
describe('Given the news of the days', () => {
  const repository = new NewsRepository();
  const before = { ...NEWS_DAY, day: '2027-01-03', stories: [{ ...FILM, id: 'di ieri' }], chosen: [] };
  let bound: Deps;
  let testDatabase: TestDatabase;

  beforeAll(async () => {
    bound = deps();
    testDatabase = await createTestDatabase();
  });

  beforeEach(async () => {
    initDeps({ ...bound, database: testDatabase.database });
    await testDatabase.database.delete(news);
  });

  afterEach(() => {
    initDeps(bound);
  });

  afterAll(async () => {
    await testDatabase.drop();
  });

  it('Then before the first ones there is nothing', async () => {
    expect.assertions(3);

    await expect(repository.last()).resolves.toBeNull();
    await expect(repository.has(NEWS_DAY.day, NEWS_DAY.sites)).resolves.toBe(false);
    await expect(repository.besides(NEWS_DAY.day)).resolves.toEqual([]);
  });

  it('Then the last day is given as it was kept, whatever order they came in', async () => {
    expect.assertions(1);
    await repository.save(NEWS_DAY);
    await repository.save(before);

    await expect(repository.last()).resolves.toEqual(NEWS_DAY);
  });

  it('Then a day kept again is another one, and the others stay', async () => {
    expect.assertions(4);
    await repository.save(before);
    await repository.save(NEWS_DAY);
    const again = {
      ...NEWS_DAY,
      gatheredAt: new Date('2027-01-04T09:00:00Z'),
      sites: 'others',
      stories: [],
      chosen: [],
    };

    await repository.save(again);

    await expect(repository.last()).resolves.toEqual(again);
    await expect(repository.has(NEWS_DAY.day, 'others')).resolves.toBe(true);
    await expect(repository.has(NEWS_DAY.day, NEWS_DAY.sites)).resolves.toBe(false);
    await expect(repository.has(before.day, before.sites)).resolves.toBe(true);
  });

  it('Then the stories of the other days are known by their ids, chosen or not', async () => {
    expect.assertions(2);
    await repository.save(before);
    await repository.save(NEWS_DAY);

    await expect(repository.besides(NEWS_DAY.day)).resolves.toEqual(['di ieri']);
    await expect(repository.besides('2027-01-05')).resolves.toEqual(
      expect.arrayContaining(['di ieri', FILM.id, BOOK.id]),
    );
  });

  it('Then a choice is written on its day alone, and leaves the rest of it', async () => {
    expect.assertions(2);
    await repository.save(before);
    await repository.save(NEWS_DAY);
    const chosen = [{ id: FILM.id, summary: 'Torna in sala.', why: null }];

    await repository.choose(NEWS_DAY.day, chosen);

    await expect(repository.last()).resolves.toEqual({ ...NEWS_DAY, chosen });

    await testDatabase.database.delete(news).where(eq(news.day, NEWS_DAY.day));

    await expect(repository.last()).resolves.toEqual(before);
  });

  it('Then the days before one are forgotten, and that one stays', async () => {
    expect.assertions(2);
    await repository.save({ ...before, day: '2027-01-02' });
    await repository.save(before);
    await repository.save(NEWS_DAY);

    await repository.forgetBefore(before.day);

    await expect(repository.has('2027-01-02', before.sites)).resolves.toBe(false);
    await expect(repository.besides('2027-01-05')).resolves.toEqual(
      expect.arrayContaining(['di ieri', FILM.id, BOOK.id]),
    );
  });
});
