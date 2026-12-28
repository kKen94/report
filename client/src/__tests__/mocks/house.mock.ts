import type { HouseAnswer } from '@models';

/** The services at home on the Monday of the samples, two minutes before ten: the photos have stopped at 9:18. */
export const HOUSE: HouseAnswer = {
  address: 'https://uptime.test/status/casa',
  readAt: '2026-12-28T08:58:00.000Z',
  groups: [
    {
      name: 'Musica',
      services: [
        { name: 'Radio', state: 'up' },
        { name: 'Dischi', state: 'up' },
      ],
    },
    { name: 'Luci', services: [{ name: 'Luci', state: 'maintenance' }] },
    { name: 'Foto', services: [{ name: 'Album', state: 'down', since: '2026-12-28T08:18:00.000Z' }] },
  ],
};
