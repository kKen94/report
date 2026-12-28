import { beforeEach, describe, expect, it, vi } from 'vitest';
import { WebPushError, generateVAPIDKeys, sendNotification } from 'web-push';
import { WebPushIntegration } from '@integrations';
import { ServiceUnavailableError } from '@models';
import { DELIVERY, NOTICE_PAYLOAD, PHONE } from '../mocks/notice.mock.ts';

vi.mock('web-push', async importOriginal => ({
  ...(await importOriginal<typeof import('web-push')>()),
  sendNotification: vi.fn(),
}));

/**
 * @param statusCode - what the maker's server answered with.
 * @returns the library's error, which has the address in it.
 */
function refusal(statusCode: number): WebPushError {
  return new WebPushError('Received unexpected response code', statusCode, {}, 'no', PHONE.endpoint);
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

  it('Then a notice is handed over signed by the app, for as long as it is of use, in whole seconds', async () => {
    expect.assertions(2);
    vi.mocked(sendNotification).mockResolvedValue({ statusCode: 201, body: '', headers: {} });

    await expect(new WebPushIntegration().send(PHONE, NOTICE_PAYLOAD, keys, DELIVERY)).resolves.toBe('sent');
    expect(sendNotification).toHaveBeenCalledExactlyOnceWith(
      { endpoint: PHONE.endpoint, keys: { p256dh: PHONE.p256dh, auth: PHONE.auth } },
      JSON.stringify(NOTICE_PAYLOAD),
      { vapidDetails: { subject: 'https://report.test', ...keys }, TTL: 1_201, urgency: 'high', timeout: 10_000 },
    );
  });

  it.each([404, 410])('Then when it answers %i the browser is gone', async status => {
    expect.assertions(1);
    vi.mocked(sendNotification).mockRejectedValue(refusal(status));

    await expect(new WebPushIntegration().send(PHONE, NOTICE_PAYLOAD, keys, DELIVERY)).resolves.toBe('gone');
  });

  it.each([
    ['a refusal', refusal(429), 'web.push.apple.com did not take the notice (status 429)'],
    [
      'a line that falls',
      Object.assign(new Error('connect to a-made-up-phone'), { code: 'ECONNRESET' }),
      'web.push.apple.com did not take the notice (ECONNRESET)',
    ],
    ['a silence', new Error('Socket timeout'), 'web.push.apple.com did not take the notice (no answer)'],
  ])('Then %s is an error without the address, which is a secret', async (_case, error, expected) => {
    expect.assertions(3);
    vi.mocked(sendNotification).mockRejectedValue(error);

    const failure = await new WebPushIntegration()
      .send(PHONE, NOTICE_PAYLOAD, keys, DELIVERY)
      .catch((thrown: unknown) => thrown as Error);

    expect(failure).toBeInstanceOf(ServiceUnavailableError);
    expect((failure as Error).message).toBe(expected);
    expect(String((failure as Error).cause)).not.toContain('a-made-up-phone');
  });
});
