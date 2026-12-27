import { beforeEach, describe, expect, it, vi } from 'vitest';
import { WebPushError, generateVAPIDKeys, sendNotification } from 'web-push';
import { WebPushIntegration } from '@integrations';
import { type NoticePayload, ServiceUnavailableError } from '@models';

vi.mock('web-push', async importOriginal => ({
  ...(await importOriginal<typeof import('web-push')>()),
  sendNotification: vi.fn(),
}));

const ADDRESS = { endpoint: 'https://web.push.apple.com/a-secret-address', p256dh: 'their-key', auth: 'their-secret' };
const PAYLOAD = { notification: { title: 'Sole fino alle 16:45.' } } as NoticePayload;

/**
 * @param statusCode - what the maker's server answered with.
 * @returns the library's error, which has the address in it.
 */
function refusal(statusCode: number): WebPushError {
  return new WebPushError('Received unexpected response code', statusCode, {}, 'no', ADDRESS.endpoint);
}

describe('Given the server of a browser’s maker', () => {
  const keys = generateVAPIDKeys();

  beforeEach(() => {
    vi.mocked(sendNotification).mockReset();
  });

  it('Then a pair of keys is new each time', () => {
    expect.assertions(2);

    const made = new WebPushIntegration().newKeys();

    expect(made).toEqual({ publicKey: expect.any(String) as string, privateKey: expect.any(String) as string });
    expect(made).not.toEqual(new WebPushIntegration().newKeys());
  });

  it('Then a notice is handed over signed by the app, for an hour at most', async () => {
    expect.assertions(2);
    vi.mocked(sendNotification).mockResolvedValue({ statusCode: 201, body: '', headers: {} });

    await expect(new WebPushIntegration().send(ADDRESS, PAYLOAD, keys)).resolves.toBe('sent');
    expect(sendNotification).toHaveBeenCalledExactlyOnceWith(
      { endpoint: ADDRESS.endpoint, keys: { p256dh: 'their-key', auth: 'their-secret' } },
      JSON.stringify(PAYLOAD),
      { vapidDetails: { subject: 'https://report.test', ...keys }, TTL: 3_600, timeout: 10_000 },
    );
  });

  it.each([404, 410])('Then when it answers %i the browser is gone', async status => {
    expect.assertions(1);
    vi.mocked(sendNotification).mockRejectedValue(refusal(status));

    await expect(new WebPushIntegration().send(ADDRESS, PAYLOAD, keys)).resolves.toBe('gone');
  });

  it.each([
    ['a refusal', refusal(429), 'web.push.apple.com did not take the notice (status 429)'],
    [
      'a line that falls',
      Object.assign(new Error('connect to a-secret-address'), { code: 'ECONNRESET' }),
      'web.push.apple.com did not take the notice (ECONNRESET)',
    ],
    ['a silence', new Error('Socket timeout'), 'web.push.apple.com did not take the notice (no answer)'],
  ])('Then %s is an error without the address, which is a secret', async (_case, error, expected) => {
    expect.assertions(3);
    vi.mocked(sendNotification).mockRejectedValue(error);

    const failure = await new WebPushIntegration()
      .send(ADDRESS, PAYLOAD, keys)
      .catch((thrown: unknown) => thrown as Error);

    expect(failure).toBeInstanceOf(ServiceUnavailableError);
    expect((failure as Error).message).toBe(expected);
    expect(String((failure as Error).cause)).not.toContain('a-secret-address');
  });
});
