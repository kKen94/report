import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { savedStories } from '@db';
import { deps, initDeps } from '@deps';
import type { Deps } from '@models';
import { SavedStoryRepository } from '@repositories';
import { BOOK_TO_READ, FILM_TO_READ } from '../mocks/news.mock.ts';
import { at } from '../support/sample-weather.ts';
import { type TestDatabase, createTestDatabase } from '../support/test-database.ts';

// On a real Postgres: what matters here is which rows each query touches, and that a story comes back as it was.
describe('Given the stories the person has saved', () => {
  const repository = new SavedStoryRepository();
  let bound: Deps;
  let testDatabase: TestDatabase;

  beforeAll(async () => {
    bound = deps();
    testDatabase = await createTestDatabase();
  });

  beforeEach(async () => {
    initDeps({ ...bound, database: testDatabase.database });
    await testDatabase.database.delete(savedStories);
    await repository.save(FILM_TO_READ, at(8));
    await repository.save(BOOK_TO_READ, at(9));
  });

  afterEach(() => {
    initDeps(bound);
  });

  afterAll(async () => {
    await testDatabase.drop();
  });

  it('Then they are given whole, the last one saved first', async () => {
    expect.assertions(1);

    await expect(repository.list()).resolves.toEqual([BOOK_TO_READ, FILM_TO_READ]);
  });

  it('Then one saved again keeps its place, and what it said', async () => {
    expect.assertions(1);

    await repository.save({ ...FILM_TO_READ, summary: null }, at(10));

    await expect(repository.list()).resolves.toEqual([BOOK_TO_READ, FILM_TO_READ]);
  });

  it('Then one that is taken off is not in the list, and goes back to its place', async () => {
    expect.assertions(4);

    await expect(repository.setRemoved(FILM_TO_READ.id, at(10))).resolves.toBe(true);
    await expect(repository.list()).resolves.toEqual([BOOK_TO_READ]);

    await expect(repository.setRemoved(FILM_TO_READ.id, null)).resolves.toBe(true);
    await expect(repository.list()).resolves.toEqual([BOOK_TO_READ, FILM_TO_READ]);
  });

  it('Then one that is not there can not be taken off', async () => {
    expect.assertions(2);

    await expect(repository.setRemoved('nessuna', at(10))).resolves.toBe(false);
    await expect(repository.list()).resolves.toHaveLength(2);
  });

  it('Then only the ones taken off before a moment are forgotten', async () => {
    expect.assertions(3);
    await repository.setRemoved(FILM_TO_READ.id, at(10));

    await repository.forget(at(10));

    await expect(repository.setRemoved(FILM_TO_READ.id, at(10))).resolves.toBe(true);

    await repository.forget(at(11));

    await expect(repository.setRemoved(FILM_TO_READ.id, null)).resolves.toBe(false);
    await expect(repository.list()).resolves.toEqual([BOOK_TO_READ]);
  });
});
