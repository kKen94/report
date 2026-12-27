import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { noticeKeys, noticeSubscriptions } from '@db';
import { deps, initDeps } from '@deps';
import type { Deps, NoticeSubscription } from '@models';
import { NoticeRepository } from '@repositories';
import { type TestDatabase, createTestDatabase } from '../support/test-database.ts';

// On a real Postgres: what matters here is that there is one pair of keys forever, and one notice a day.
describe('Given the browsers that want the notice', () => {
  const repository = new NoticeRepository();
  const phone: NoticeSubscription = {
    endpoint: 'https://web.push.apple.com/phone',
    p256dh: 'key',
    auth: 'secret',
    time: '07:30',
    sentDay: null,
  };
  let bound: Deps;
  let testDatabase: TestDatabase;

  beforeAll(async () => {
    bound = deps();
    testDatabase = await createTestDatabase();
  });

  beforeEach(async () => {
    initDeps({ ...bound, database: testDatabase.database });
    await testDatabase.database.delete(noticeSubscriptions);
    await testDatabase.database.delete(noticeKeys);
  });

  afterEach(() => {
    initDeps(bound);
  });

  afterAll(async () => {
    await testDatabase.drop();
  });

  describe('When the keys are asked for', () => {
    it('Then they are made once, even when the first requests come together', async () => {
      expect.assertions(4);
      let made = 0;
      const make = vi.fn(() => {
        made += 1;
        return { publicKey: `public-${made}`, privateKey: `private-${made}` };
      });

      const [one, two] = await Promise.all([repository.keys(make), repository.keys(make)]);

      expect(one.publicKey).toMatch(/^public-[12]$/);
      expect(one).toEqual(two);

      make.mockClear();

      await expect(repository.keys(make)).resolves.toEqual(one);
      expect(make).not.toHaveBeenCalled();
    });
  });

  describe('When a browser asks for the notice', () => {
    it('Then it is there once, with what it asked for last', async () => {
      expect.assertions(1);
      await repository.save(phone);
      await repository.save({ ...phone, time: '08:00', sentDay: '2027-01-04' });

      await expect(repository.list()).resolves.toEqual([{ ...phone, time: '08:00', sentDay: '2027-01-04' }]);
    });

    it('Then it is forgotten when it asks to stop, and the others stay', async () => {
      expect.assertions(1);
      const tablet = { ...phone, endpoint: 'https://web.push.apple.com/tablet' };
      await repository.save(phone);
      await repository.save(tablet);
      await repository.remove(phone.endpoint);
      await repository.remove(phone.endpoint);

      await expect(repository.list()).resolves.toEqual([tablet]);
    });
  });

  describe('When the notice of a day is about to go', () => {
    it('Then only the first to say so sends it, and it can be taken back', async () => {
      expect.assertions(5);
      await repository.save(phone);

      const claims = await Promise.all([1, 2, 3].map(async () => repository.markSent(phone.endpoint, '2027-01-04')));

      expect(claims.filter(Boolean)).toHaveLength(1);
      await expect(repository.markSent(phone.endpoint, null)).resolves.toBe(true);
      await expect(repository.markSent(phone.endpoint, '2027-01-04')).resolves.toBe(true);
      await expect(repository.markSent(phone.endpoint, '2027-01-05')).resolves.toBe(true);
      await expect(repository.markSent('https://web.push.apple.com/nobody', '2027-01-04')).resolves.toBe(false);
    });
  });
});
