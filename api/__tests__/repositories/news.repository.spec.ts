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
    await expect(repository.chosenBesides(NEWS_DAY.day)).resolves.toEqual([]);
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

  it('Then the stories to read of the other days are known by their ids, without the ones nobody had to', async () => {
    expect.assertions(2);
    const chosen = NEWS_DAY.chosen.slice(0, 1);
    await repository.save(before);
    await repository.save({ ...NEWS_DAY, chosen });

    await expect(repository.chosenBesides(before.day)).resolves.toEqual([BOOK.id]);
    await expect(repository.chosenBesides(NEWS_DAY.day)).resolves.toEqual([]);
  });

  it('Then a day is given as it was kept, and one that is not there is not', async () => {
    expect.assertions(2);
    await repository.save(before);
    await repository.save(NEWS_DAY);

    await expect(repository.on(before.day)).resolves.toEqual(before);
    await expect(repository.on('2027-01-02')).resolves.toBeNull();
  });

  it('Then the days before one are the ones that had something to read, the last one first', async () => {
    expect.assertions(2);
    await repository.save({ ...NEWS_DAY, day: '2027-01-01' });
    await repository.save(before);
    await repository.save({ ...NEWS_DAY, day: '2027-01-02' });
    await repository.save(NEWS_DAY);

    await expect(repository.before(NEWS_DAY.day)).resolves.toEqual(['2027-01-02', '2027-01-01']);
    await expect(repository.before('2027-01-01')).resolves.toEqual([]);
  });

  it('Then a story is found on the day it was to read, before any other, and then on the last one', async () => {
    expect.assertions(3);
    const [toRead, last] = [NEWS_DAY, { ...NEWS_DAY, day: '2027-01-05', chosen: [] }];
    await repository.save({ ...before, stories: [FILM] });
    await repository.save(toRead);
    await repository.save(last);

    await expect(repository.withStory(FILM.id)).resolves.toEqual(toRead);

    await repository.choose(toRead.day, []);

    await expect(repository.withStory(FILM.id)).resolves.toEqual(last);
    await expect(repository.withStory('"nessuna"')).resolves.toBeNull();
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
    await expect(repository.on(before.day)).resolves.toEqual(before);
  });
});
