import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { noticeKeys, noticeSubscriptions } from '@db';
import { deps, initDeps } from '@deps';
import type { Deps, NoticeSubscription } from '@models';
import { NoticeRepository } from '@repositories';
import { PHONE } from '../mocks/notice.mock.ts';
import { at } from '../support/sample-weather.ts';
import { type TestDatabase, createTestDatabase } from '../support/test-database.ts';

// On a real Postgres: what matters here is that there is one pair of keys forever, and that each notice goes once.
describe('Given the browsers that want the notices', () => {
  const repository = new NoticeRepository();
  const phone = { ...PHONE, time: '07:30', departures: false, sentDay: null };
  const kept: NoticeSubscription = { ...phone, toldStart: null };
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

      await expect(repository.list()).resolves.toEqual([{ ...kept, time: '08:00', sentDay: '2027-01-04' }]);
    });

    it('Then it can do without the morning one, and what it was told before stays', async () => {
      expect.assertions(4);

      await expect(repository.find(phone.endpoint)).resolves.toBeUndefined();

      await repository.save(phone);

      await expect(repository.markTold(phone.endpoint, at(9))).resolves.toBe(true);

      await repository.save({ ...phone, time: null, departures: true });

      await expect(repository.find(phone.endpoint)).resolves.toEqual({
        ...kept,
        time: null,
        departures: true,
        toldStart: at(9),
      });
      await expect(repository.find('https://web.push.apple.com/nobody')).resolves.toBeUndefined();
    });

    it('Then it is forgotten when it asks to stop, and the others stay', async () => {
      expect.assertions(1);
      const tablet = { ...phone, endpoint: 'https://web.push.apple.com/tablet' };
      await repository.save(phone);
      await repository.save(tablet);
      await repository.remove(phone.endpoint);
      await repository.remove(phone.endpoint);

      await expect(repository.list()).resolves.toEqual([{ ...tablet, toldStart: null }]);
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

    it('Then the same holds for the one of when to leave', async () => {
      expect.assertions(5);
      await repository.save(phone);

      const claims = await Promise.all([1, 2, 3].map(async () => repository.markTold(phone.endpoint, at(9))));

      expect(claims.filter(Boolean)).toHaveLength(1);
      await expect(repository.markTold(phone.endpoint, null)).resolves.toBe(true);
      await expect(repository.markTold(phone.endpoint, null)).resolves.toBe(false);
      await expect(repository.markTold(phone.endpoint, at(9))).resolves.toBe(true);
      await expect(repository.markTold('https://web.push.apple.com/nobody', at(9))).resolves.toBe(false);
    });
  });
});
