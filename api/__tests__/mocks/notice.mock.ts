import type { NoticeAddress, NoticeKeys, NoticePayload } from '@models';

/**
 * A made-up phone, as a browser describes itself: the server is Apple's, one of those the api writes to, but nobody has
 * that address on it, and the two keys have the right length and open nothing.
 */
export const PHONE: NoticeAddress = {
  endpoint: 'https://web.push.apple.com/a-made-up-phone',
  p256dh: 'p'.repeat(87),
  auth: 's'.repeat(22),
};

/** The keys the api signs with, where nobody checks the signature. */
export const NOTICE_KEYS: NoticeKeys = { publicKey: 'public', privateKey: 'private' };

/** What a notice says, as far as the specs look at it. */
export const NOTICE_PAYLOAD = { notification: { title: 'Sole fino alle 16:45.' } } as NoticePayload;
