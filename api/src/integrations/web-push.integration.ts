import { WebPushError, generateVAPIDKeys, sendNotification } from 'web-push';
import { CONSTANTS } from '@constants';
import { deps } from '@deps';
import {
  type NoticeAddress,
  type NoticeDelivery,
  type NoticeKeys,
  type NoticePayload,
  ServiceUnavailableError,
} from '@models';

/** The servers of the browsers' makers, which take a notice to one browser (Web Push). They cannot read it. */
export class WebPushIntegration {
  /**
   * @returns a new pair of keys to sign the notices with.
   */
  newKeys(): NoticeKeys {
    return generateVAPIDKeys();
  }

  /**
   * Hands over a notice for a browser.
   *
   * @param address - where the browser gets its notices, with the keys only it can read them with.
   * @param payload - the notice.
   * @param keys - the pair it was promised to come from.
   * @param delivery - for how long it is of use, and whether a phone that saves its battery is to be woken for it.
   * @returns `sent`, or `gone` when the browser does not want notices any more: its address must be forgotten.
   * @throws ServiceUnavailableError when the server does not take it: trying again can help.
   */
  async send(
    { endpoint, p256dh, auth }: NoticeAddress,
    payload: NoticePayload,
    keys: NoticeKeys,
    { lastsMs, urgency }: NoticeDelivery,
  ): Promise<'sent' | 'gone'> {
    try {
      await sendNotification({ endpoint, keys: { p256dh, auth } }, JSON.stringify(payload), {
        // Whom the maker writes to when something is wrong with the notices: the app itself.
        vapidDetails: { subject: deps().environment.publicUrl, ...keys },
        TTL: Math.ceil(lastsMs / CONSTANTS.SECOND_MS),
        urgency,
        timeout: CONSTANTS.OUTSIDE.TIMEOUT_MS,
      });
      return 'sent';
    } catch (error: unknown) {
      const status = error instanceof WebPushError ? error.statusCode : undefined;
      if (status === 404 || status === 410) return 'gone';
      // The library's errors carry the address, which is a secret: only the reason goes on.
      const reason = status === undefined ? (error as NodeJS.ErrnoException).code : `status ${status}`;
      throw new ServiceUnavailableError(
        `${new URL(endpoint).hostname} did not take the notice (${reason ?? 'no answer'})`,
      );
    }
  }
}

/** The instance the services use. */
export const webPushIntegration = new WebPushIntegration();
