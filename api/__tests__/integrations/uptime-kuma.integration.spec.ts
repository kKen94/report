import { type Mock, beforeEach, describe, expect, it, vi } from 'vitest';
import { UptimeKumaIntegration } from '@integrations';
import { ServiceUnavailableError } from '@models';
import { BEATS_ANSWER, HOUSE, PAGE_ANSWER, STATUS_PAGE } from '../mocks/house.mock.ts';

describe('Given a status page of Uptime Kuma', () => {
  let asked: Mock<typeof fetch>;

  /** Makes it answer about the page and about the beats, each with a text or with the JSON of anything else. */
  const answer = (page: unknown, beats: unknown): void => {
    asked.mockImplementation(async url => {
      const body = (url as URL).pathname.includes('/heartbeat/') ? beats : page;
      return Promise.resolve(new Response(typeof body === 'string' ? body : JSON.stringify(body)));
    });
  };

  beforeEach(() => {
    asked = vi.spyOn(globalThis, 'fetch');
  });

  it.each([STATUS_PAGE, `${STATUS_PAGE}/`])('Then at %s the page and its beats are asked for', async address => {
    expect.assertions(1);
    answer(PAGE_ANSWER, BEATS_ANSWER);

    await new UptimeKumaIntegration().groups(address);

    expect(asked.mock.calls.map(([url]) => String(url as URL))).toEqual([
      'https://uptime.test/api/status-page/casa',
      'https://uptime.test/api/status-page/heartbeat/casa',
    ]);
  });

  it('Then it gives its groups, with how each service is and since when it is down', async () => {
    expect.assertions(1);
    answer(PAGE_ANSWER, BEATS_ANSWER);

    await expect(new UptimeKumaIntegration().groups(STATUS_PAGE)).resolves.toEqual(HOUSE.groups);
  });

  it('Then a group that watches nothing yet is left out', async () => {
    expect.assertions(1);
    const empty = { id: 3, name: 'Da fare', weight: 3, monitorList: [] };
    answer({ ...PAGE_ANSWER, publicGroupList: [empty, ...PAGE_ANSWER.publicGroupList] }, BEATS_ANSWER);

    await expect(new UptimeKumaIntegration().groups(STATUS_PAGE)).resolves.toEqual(HOUSE.groups);
  });

  it.each([
    ['down in every beat it has', [0, 0], 'down', null],
    ['being tried again', [1, 2], 'up', null],
    ['in a state nobody knows', [1, 9], 'up', null],
    ['without a beat yet', [], 'up', null],
    ['down after some work on it', [3, 0], 'down', new Date('2027-01-04T04:01:00Z')],
  ])('Then of one %s it says no more than that', async (_case, statuses, state, since) => {
    expect.assertions(1);
    const beats = statuses.map((status, minute) => ({ status, time: `2027-01-04 04:0${minute}:00.000` }));
    answer(PAGE_ANSWER, { heartbeatList: { 12: beats } });

    const [photos] = await new UptimeKumaIntegration().groups(STATUS_PAGE);

    expect(photos?.services).toEqual([{ name: 'Album', state, since }]);
  });

  it('Then a moment written with its zone is read too', async () => {
    expect.assertions(1);
    const beats = [
      { status: 1, time: '2027-01-04T03:59:00.000Z' },
      { status: 0, time: '2027-01-04T04:00:00.000Z' },
    ];
    answer(PAGE_ANSWER, { heartbeatList: { 12: beats } });

    const [photos] = await new UptimeKumaIntegration().groups(STATUS_PAGE);

    expect(photos?.services[0]?.since).toEqual(new Date('2027-01-04T04:00:00Z'));
  });

  it('Then it is asked for its data, and a page that does not exist is told by its status', async () => {
    expect.assertions(2);
    asked.mockResolvedValue(new Response('Not Found', { status: 404 }));

    const failure = new UptimeKumaIntegration().groups(STATUS_PAGE);

    await expect(failure).rejects.toThrow('Uptime Kuma answered with an error (status 404)');
    expect(asked.mock.calls[0]?.[1]?.headers).toMatchObject({ Accept: 'application/json' });
  });

  it.each([
    ['the page of a login', '<html>Login</html>', BEATS_ANSWER],
    ['another shape', { ok: false, msg: 'Not Found' }, BEATS_ANSWER],
    ['a beat of no moment', PAGE_ANSWER, { heartbeatList: { 12: [{ status: 1, time: 'yesterday' }] } }],
  ])('Then %s is not taken for an answer', async (_case, page, beats) => {
    expect.assertions(2);
    answer(page, beats);

    const failure = new UptimeKumaIntegration().groups(STATUS_PAGE);

    await expect(failure).rejects.toBeInstanceOf(ServiceUnavailableError);
    await expect(failure).rejects.toThrow('Uptime Kuma answered something else than what was asked');
  });
});
