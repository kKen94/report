import type { StationReading } from '@models';
import { TOWN } from './place.mock.ts';

/** Six in the morning of the sample day in Rome, in seconds since 1970. */
export const SIX = 1_799_038_800;

/** An hour, in seconds. */
export const HOUR = 3_600;

/** What Meteo-Hub answers with: two stations with their measures, one that has none that is known, one that is mute. */
export const STATIONS_ANSWER = {
  data: [
    {
      stat: { lat: 43.81, lon: 11.26, net: 'valley', details: [{ var: 'B01019', val: 'mill' }] },
      prod: [
        {
          var: 'B12101',
          val: [
            { val: 276.15, ref: '2027-01-04T04:30:00', rel: 1 },
            { val: 275.65, ref: '2027-01-04T04:45:00', rel: 1 },
            { val: 276.4, ref: '2027-01-04T04:15:00', rel: 1 },
          ],
        },
      ],
    },
    {
      stat: { lat: 43.75, lon: 11.2, net: 'hills' },
      prod: [
        { var: 'B12101', val: [{ val: 274.15, ref: '2027-01-04T04:30:00', rel: 1 }] },
        { var: 'B12101', val: [{ val: null, ref: '2027-01-04T04:45:00', rel: 1 }] },
      ],
    },
    {
      stat: { lat: 43.7, lon: 11.3, net: 'hills' },
      prod: [{ var: 'B12101', val: [{ val: null, ref: '2027-01-04T04:45:00', rel: 1 }] }],
    },
    { stat: { lat: 43.9, lon: 11.3, net: 'hills' }, prod: [] },
  ],
};

/** What Open-Meteo answers with for the temperatures of two points. */
export const POINTS_ANSWER = [
  { latitude: 43.8, elevation: 52, hourly: { time: [SIX, SIX + HOUR], temperature_2m: [3.5, 4] } },
  { latitude: 43.9, elevation: 310, location_id: 1, hourly: { time: [SIX, SIX + HOUR], temperature_2m: [1.5] } },
];

/** Four stations next to the town, one in each direction, which measured four degrees at six. */
export const AROUND: readonly StationReading[] = [
  { latitude: TOWN.latitude + 0.02, longitude: TOWN.longitude, at: SIX, temperature: 4 },
  { latitude: TOWN.latitude - 0.02, longitude: TOWN.longitude, at: SIX, temperature: 4 },
  { latitude: TOWN.latitude, longitude: TOWN.longitude + 0.03, at: SIX, temperature: 4 },
  { latitude: TOWN.latitude, longitude: TOWN.longitude - 0.03, at: SIX, temperature: 4 },
];
