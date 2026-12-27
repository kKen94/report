/** The address a browser gives for a made-up device, as the service reads it. */
export const DEVICE: Pick<PushSubscription, 'endpoint' | 'toJSON'> = {
  endpoint: 'https://push.example/device',
  toJSON: () => ({ endpoint: 'https://push.example/device', keys: { p256dh: 'half', auth: 'secret' } }),
};
