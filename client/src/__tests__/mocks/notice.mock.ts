import type { NoticeWishes } from '@models';

/** The address a browser gives for a made-up device, as the service reads it. */
export const DEVICE: Pick<PushSubscription, 'endpoint' | 'toJSON'> = {
  endpoint: 'https://push.example/device',
  toJSON: () => ({ endpoint: 'https://push.example/device', keys: { p256dh: 'half', auth: 'secret' } }),
};

/** What can be asked for on it: the morning one at seven, and the one of when to leave too. */
export const MORNING: NoticeWishes = { time: '07:00', departures: false };
export const BOTH: NoticeWishes = { time: '07:00', departures: true };

/** What the api says before it is asked. */
export const OFFER = { publicKey: 'key', departures: true };
