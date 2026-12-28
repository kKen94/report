import type { DepartureSettings, MapPoint } from '@models';
import { at } from '../support/sample-weather.ts';

/** The file on the server with a made-up key and a made-up address, and what it says. */
export const DEPARTURES_FILE = `# La chiave di TomTom, e da dove parto
una-chiave-finta

Via dei Tigli 3, Borgo
`;
export const SETTINGS: DepartureSettings = { key: 'una-chiave-finta', home: 'Via dei Tigli 3, Borgo' };

/** Where the made-up addresses are: home, and two streets of the same town. */
export const HOME: MapPoint = { latitude: 43.8, longitude: 11.25 };
export const SURGERY: MapPoint = { latitude: 43.77, longitude: 11.2 };
export const THEATRE: MapPoint = { latitude: 43.78, longitude: 11.3 };

/** The addresses, as a calendar writes them. */
export const SURGERY_ADDRESS = 'Studio Verdi, Via Lunga 12, 50100 Borgo';
export const THEATRE_ADDRESS = 'Piazza Tonda 1, 50100 Borgo';

/** What TomTom answers about an address it is sure of. */
export const ADDRESSES_ANSWER = {
  summary: { query: 'via lunga 12 50100 borgo', numResults: 1 },
  results: [
    {
      type: 'Point Address',
      score: 12.5,
      matchConfidence: { score: 0.95 },
      address: { freeformAddress: 'Via Lunga 12, 50100 Borgo' },
      position: { lat: 43.77, lon: 11.2 },
    },
  ],
};

/** What it answers about the way there, to be there at ten to nine: 24 minutes and a half. */
export const ROUTES_ANSWER = {
  formatVersion: '0.0.12',
  routes: [
    {
      summary: {
        lengthInMeters: 9_400,
        travelTimeInSeconds: 1_470,
        trafficDelayInSeconds: 240,
        departureTime: '2027-01-04T08:25:30+01:00',
        arrivalTime: '2027-01-04T08:50:00+01:00',
      },
    },
  ],
};

/** When to be at the surgery: at nine, ten minutes before to park. */
export const BY_NINE = at(9 - 1 / 6);
