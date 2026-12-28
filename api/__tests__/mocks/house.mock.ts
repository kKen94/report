import type { House } from '@models';

/** The address of a made-up status page. */
export const STATUS_PAGE = 'https://uptime.test/status/casa';

/** The services at home, with one that has stopped at 5 of the first day of the samples, and one being worked on. */
export const HOUSE: House = {
  address: STATUS_PAGE,
  readAt: new Date('2027-01-04T05:59:00Z'),
  groups: [
    { name: 'Foto', services: [{ name: 'Album', state: 'down', since: new Date('2027-01-04T04:00:00Z') }] },
    {
      name: 'Musica',
      services: [
        { name: 'Radio', state: 'up', since: null },
        { name: 'Dischi', state: 'maintenance', since: null },
      ],
    },
  ],
};

/** What Uptime Kuma answers about a page like it: its groups first, then the last beats of what it watches. */
export const PAGE_ANSWER = {
  config: { slug: 'casa', title: 'Casa' },
  incidents: [],
  publicGroupList: [
    { id: 1, name: 'Foto', weight: 1, monitorList: [{ id: 12, name: 'Album', sendUrl: 0, type: 'http' }] },
    {
      id: 2,
      name: 'Musica',
      weight: 2,
      monitorList: [
        { id: 3, name: 'Radio', sendUrl: 0, type: 'http' },
        { id: 4, name: 'Dischi', sendUrl: 0, type: 'port' },
      ],
    },
  ],
  maintenanceList: [],
};

/** The moment those beats are read at: a minute after the last one of the service that is down. */
export const BEATS_READ_AT = new Date('2027-01-04T04:02:00Z');

export const BEATS_ANSWER = {
  heartbeatList: {
    3: [{ status: 1, time: '2027-01-04 05:58:30.120', msg: '', ping: 12 }],
    4: [{ status: 3, time: '2027-01-04 05:58:31.000', msg: '', ping: null }],
    12: [
      { status: 0, time: '2027-01-04 03:57:00.000', msg: '', ping: null },
      { status: 1, time: '2027-01-04 03:58:00.000', msg: '', ping: 20 },
      { status: 2, time: '2027-01-04 03:59:00.000', msg: '', ping: null },
      { status: 0, time: '2027-01-04 04:00:00.000', msg: '', ping: null },
      { status: 0, time: '2027-01-04 04:01:00.000', msg: '', ping: null },
    ],
  },
  uptimeList: { '3_24': 1 },
};
